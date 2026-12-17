// Checks the live monitor's parts that only a window would otherwise exercise: renders at the display's backing
// scale, the rendering thread, navigation, and the Mac presenter's drawing. Build the crt-monitor-probe target.

#include "app/crt/monitor_frame.h"
#include "app/crt/monitor_view.h"
#include "app/util/expand_cel_canvas.h"
#include "doc/image.h"
#include "doc/primitives.h"
#include "os/skia/skia_surface.h"

#ifdef __APPLE__
  #include "app/crt/mac_drawing.h"
#endif

#include <chrono>
#include <cmath>
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

using namespace app::crt;
using Clock = std::chrono::steady_clock;

static int failures = 0;

static void expect(bool ok, const std::string& what)
{
  std::cout << (ok ? "PASS " : "FAIL ") << what << "\n";
  if (!ok)
    ++failures;
}

// Black and white cells, opaque.
static RGBAImage cells(int w, int h)
{
  RGBAImage image{ w, h, std::vector<uint8_t>(size_t(w) * h * 4) };
  for (int y = 0; y < h; ++y) {
    for (int x = 0; x < w; ++x) {
      uint8_t* p = image.rgba.data() + (size_t(y) * w + x) * 4;
      const uint8_t v = ((x / 4) + (y / 8)) % 2 ? 255 : 0;
      p[0] = p[1] = p[2] = v;
      p[3] = 255;
    }
  }
  return image;
}

int main()
{
  std::cout.setf(std::ios::unitbuf);
  const RGBAImage source = cells(320, 200);

  // A frame keeps the helper's size in points at any backing scale.
  for (bool mame : { false, true }) {
    for (int scale : { 2, 3 }) {
      for (bool trueAspect : { true, false }) {
        MonitorSettings s;
        s.mame = mame;
        s.scale = scale;
        s.trueAspect = trueAspect;
        const std::string name = std::string(mame ? "deluxe " : "vice ") + std::to_string(scale) + "x" +
                                 (trueAspect ? "" : " square");
        const RenderedFrame one = renderLikeHelper(source, s, 1);
        const RenderedFrame two = renderLikeHelper(source, s, 2);
        expect(one.image.width == one.pointWidth && one.image.height == one.pointHeight,
               name + ": 1x pixels are points (" + std::to_string(one.pointWidth) + "x" +
                 std::to_string(one.pointHeight) + ")");
        expect(two.pointWidth == one.pointWidth && two.pointHeight == one.pointHeight &&
                 two.image.width == 2 * one.pointWidth && two.image.height == 2 * one.pointHeight,
               name + ": 2x backing doubles pixels, not points");
        if (!mame) {
          int w = 0, h = 0;
          rawPreviewSize(320, 200, s, w, h);
          expect(w == one.pointWidth && h == one.pointHeight,
                 name + ": a picture without CRT processing keeps VICE's size (" + std::to_string(w) + "x" +
                   std::to_string(h) + ")");
        }
      }
    }
  }

  // The rendering thread.
  {
    std::mutex mutex;
    std::condition_variable arrived;
    std::vector<RenderWorker::Result> results;
    RenderWorker worker(
      [&](RenderWorker::Result result) {
        std::lock_guard<std::mutex> lock(mutex);
        results.push_back(std::move(result));
        arrived.notify_all();
      },
      150);
    auto waitFor = [&](auto done) {
      std::unique_lock<std::mutex> lock(mutex);
      return arrived.wait_for(lock, std::chrono::seconds(20), [&] { return done(results); });
    };
    auto take = [&] {
      std::lock_guard<std::mutex> lock(mutex);
      auto taken = std::move(results);
      results.clear();
      return taken;
    };

    MonitorSettings deluxe;
    deluxe.mame = true;
    const auto start = Clock::now();
    worker.submit({ source, deluxe, 2, 1 });
    waitFor([](const auto& r) { return r.size() >= 2; });
    const auto elapsed = Clock::now() - start;
    auto got = take();
    expect(got.size() == 2 && got[0].draft && got[0].backing == 1 && got[0].serial == 1 &&
             got[0].frame.image.width == got[0].frame.pointWidth,
           "slow renderer: a 1x draft first");
    expect(got.size() == 2 && !got[1].draft && got[1].backing == 2 && got[1].serial == 1 &&
             got[1].frame.image.width == 2 * got[1].frame.pointWidth,
           "slow renderer: then the full frame");
    expect(elapsed >= std::chrono::milliseconds(150), "slow renderer: the full frame waits for the idle delay");

    // A newer edit replaces the one before it.
    worker.submit({ source, deluxe, 2, 2 });
    worker.submit({ source, deluxe, 2, 3 });
    waitFor([](const auto& r) {
      for (const auto& result : r)
        if (!result.draft)
          return true;
      return false;
    });
    std::this_thread::sleep_for(std::chrono::milliseconds(400));
    got = take();
    bool staleFull = false, latestFull = false;
    for (const auto& result : got) {
      if (!result.draft && result.serial == 2)
        staleFull = true;
      if (!result.draft && result.serial == 3)
        latestFull = true;
    }
    expect(!staleFull && latestFull, "slow renderer: only the latest edit gets a full frame");

    MonitorSettings vice;
    worker.submit({ source, vice, 2, 4 });
    waitFor([](const auto& r) { return !r.empty(); });
    got = take();
    expect(got.size() == 1 && !got[0].draft && got[0].backing == 2 && got[0].serial == 4,
           "VICE renders the full frame at once");

    MonitorSettings broken;
    broken.viciiModel = "bogus";
    worker.submit({ source, broken, 2, 5 });
    waitFor([](const auto& r) { return !r.empty(); });
    got = take();
    expect(got.size() == 1 && !got[0].error.empty(), "a failed render reports its error: " + got[0].error);
  }

  // A stroke in progress, as the live view composites it: the tool loop's pixels where it has drawn, and the cel's
  // own pixels everywhere else, for a cel smaller than the canvas and away from its corner.
  {
    doc::ImageRef cel(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, 4, 2)));
    for (int y = 0; y < 2; ++y)
      for (int x = 0; x < 4; ++x)
        doc::put_pixel(cel.get(), x, y, doc::rgba(10 + x, 20 + y, 30, 255));
    const gfx::Point celOrigin(2, 1);
    // The tool loop's canvas covers the sprite, starts transparent, and copies the cel where it validates.
    doc::ImageRef dst(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, 8, 4)));
    doc::clear_image(dst.get(), 0);
    const gfx::Rect valid(3, 1, 2, 2);
    for (int y = valid.y; y < valid.y2(); ++y)
      for (int x = valid.x; x < valid.x2(); ++x)
        doc::put_pixel(dst.get(), x, y, doc::get_pixel(cel.get(), x - celOrigin.x, y - celOrigin.y));
    doc::put_pixel(dst.get(), 3, 1, doc::rgba(255, 0, 0, 255));
    doc::ImageRef whole =
      app::ExpandCelCanvas::wholeCanvas(dst.get(), gfx::Region(valid), gfx::Point(0, 0), cel.get(), celOrigin);
    bool ok = whole && whole->width() == 8 && whole->height() == 4;
    std::string where;
    for (int y = 0; ok && y < 4; ++y) {
      for (int x = 0; ok && x < 8; ++x) {
        doc::color_t expected = 0;
        if (x == 3 && y == 1)
          expected = doc::rgba(255, 0, 0, 255);
        else if (x >= 2 && x < 6 && y >= 1 && y < 3)
          expected = doc::rgba(10 + x - 2, 20 + y - 1, 30, 255);
        const doc::color_t actual = doc::get_pixel(whole.get(), x, y);
        if (doc::rgba_geta(expected) == 0 ? doc::rgba_geta(actual) != 0 : actual != expected) {
          ok = false;
          where = " (pixel " + std::to_string(x) + "," + std::to_string(y) + ")";
        }
      }
    }
    expect(ok, "a stroke in progress keeps the layer's untouched pixels" + where);
    doc::ImageRef created =
      app::ExpandCelCanvas::wholeCanvas(dst.get(), gfx::Region(valid), gfx::Point(0, 0), nullptr, celOrigin);
    expect(doc::get_pixel(created.get(), 0, 0) == 0 && doc::get_pixel(created.get(), 3, 1) == doc::rgba(255, 0, 0, 255),
           "a stroke on a new cel keeps its transparent canvas");
    expect(!app::ExpandCelCanvas::wholeDestCanvas(dst.get()), "only an active stroke canvas qualifies");
  }

  // Navigation, with Aseprite's editors' scroll limits.
  {
    MonitorNavigation nav;
    nav.reset(gfx::Size(600, 400));
    const gfx::Size view(800, 500);
    expect(nav.pictureRect(view, gfx::Size(600, 400)) == gfx::Rect(100, 50, 600, 400), "opens centered at 1:1");
    const gfx::PointF pointer(300, 200);
    nav.zoomAt(render::Zoom(2, 1), pointer, view);
    const gfx::Rect zoomed = nav.pictureRect(view, gfx::Size(600, 400));
    const double underX = (pointer.x - zoomed.x) / 2.0, underY = (pointer.y - zoomed.y) / 2.0;
    expect(zoomed.w == 1200 && std::abs(underX - 200) <= 0.5 && std::abs(underY - 150) <= 0.5,
           "zooming keeps the picture point under the pointer");
    nav.panBy(gfx::PointF(100000, 100000), gfx::Size(600, 400), view);
    expect(nav.pictureRect(view, gfx::Size(600, 400)) == gfx::Rect(400, 250, 1200, 800),
           "a zoomed picture pans until its corner reaches the view's center");
    nav.panBy(gfx::PointF(-100000, -100000), gfx::Size(600, 400), view);
    expect(nav.pictureRect(view, gfx::Size(600, 400)) == gfx::Rect(-800, -550, 1200, 800),
           "and its far corner");
  }
  {
    const gfx::Size picture(600, 400), view(600, 400);
    MonitorNavigation nav;
    nav.reset(picture);
    expect(!nav.zoomTo(render::Zoom::fromScale(0.5), gfx::PointF(10, 10), view, picture) &&
             nav.zoom.scale() == 1 && nav.zoom.internalScale() == 1,
           "the render's own size is the farthest out");
    int steps = 0;
    while (nav.zoom.scale() == 1 && steps < 100) {
      const double scale = nav.zoom.internalScale();
      nav.zoomTo(render::Zoom::fromScale(scale + scale * 0.05), gfx::PointF(100, 100), view, picture);
      ++steps;
    }
    expect(nav.zoom.scale() == 2 && steps < 20, "small pinch steps build up to the next zoom step");
    const gfx::Point before = nav.pictureRect(view, picture).origin();
    nav.panBy(gfx::PointF(-50, -30), picture, view);
    expect(nav.pictureRect(view, picture).origin() == before + gfx::Point(-50, -30), "a zoomed picture pans");
    while (nav.zoom.scale() > 1) {
      const double scale = nav.zoom.internalScale();
      nav.zoomTo(render::Zoom::fromScale(scale - scale * 0.05), gfx::PointF(500, 300), view, picture);
    }
    expect(nav.pictureRect(view, picture).size() == picture, "zooming back out returns to the render's own size");
    expect(!nav.zoomTo(render::Zoom(48, 1), gfx::PointF(0, 0), view, picture) && nav.zoom.scale() == 1,
           "zoom stops at 32");
    nav.reset(picture);
    nav.panBy(gfx::PointF(80, 40), picture, view);
    expect(nav.pictureRect(view, picture) == gfx::Rect(80, 40, 600, 400), "a picture that fits pans, as in the Preview");
    nav.panBy(gfx::PointF(100000, 100000), picture, view);
    expect(nav.pictureRect(view, picture) == gfx::Rect(300, 200, 600, 400),
           "until its corner reaches the view's center");

    // A picture under half the view moves only where it stays whole.
    const gfx::Size small(200, 100);
    nav.reset(small);
    nav.panBy(gfx::PointF(100000, 100000), small, view);
    expect(nav.pictureRect(view, small) == gfx::Rect(400, 300, 200, 100), "a small picture stops at the far edges");
    nav.panBy(gfx::PointF(-100000, -100000), small, view);
    expect(nav.pictureRect(view, small) == gfx::Rect(0, 0, 200, 100), "and at the near edges");

    // Center: the middle of what the editor shows, from canvas to picture points.
    const gfx::Size sprite(320, 200);
    const gfx::PointF whole = MonitorNavigation::picturePoint(gfx::PointF(160, 100), sprite, picture);
    expect(whole.x == 300 && whole.y == 200, "a canvas point in the picture");
    nav.reset(picture);
    expect(!nav.centerOn(whole, picture, view) && nav.pictureRect(view, picture) == gfx::Rect(0, 0, 600, 400),
           "an editor showing the whole canvas leaves a fitting picture where it is");
    expect(nav.centerOn(MonitorNavigation::picturePoint(gfx::PointF(40, 25), sprite, picture), picture, view) &&
             nav.pictureRect(view, picture) == gfx::Rect(225, 150, 600, 400),
           "at the render's own size it follows the editor too, as the Preview does");
    nav.zoomTo(render::Zoom(4, 1), gfx::PointF(300, 200), view, picture);
    const gfx::PointF middle = MonitorNavigation::picturePoint(gfx::PointF(200, 60), sprite, picture);
    nav.centerOn(middle, picture, view);
    const gfx::Rect followed = nav.pictureRect(view, picture);
    expect(std::abs(followed.x + middle.x * 4 - 300) <= 1 && std::abs(followed.y + middle.y * 4 - 200) <= 1,
           "zoomed in, the editor's middle sits in the middle of the view");
    expect(!nav.centerOn(middle, picture, view), "the same middle again moves nothing");
    nav.centerOn(gfx::PointF(0, 0), picture, view);
    expect(nav.pictureRect(view, picture).origin() == gfx::Point(300, 200),
           "the canvas corner comes to the view's center");

    nav.reset(picture);
    const gfx::Size wide(900, 500);
    nav.clamp(picture, wide);
    expect(nav.pictureRect(wide, picture) == gfx::Rect(150, 50, 600, 400), "a larger window keeps the picture centered");
  }

#ifdef __APPLE__
  // The presenter's drawing: black under the picture, marks over it, nothing outside the clips.
  {
    os::SkiaSurface picture, marks;
    picture.createRgba(8, 4, nullptr);
    for (int y = 0; y < 4; ++y)
      for (int x = 0; x < 8; ++x)
        picture.putPixel(gfx::rgba(255, 0, 0, 255), x, y);
    marks.createRgba(4, 2, nullptr);
    marks.clear();
    marks.putPixel(gfx::rgba(0, 255, 0, 255), 0, 0);
    CGImageRef pictureImage = createPreviewImage(picture);
    CGImageRef marksImage = createPreviewImage(marks);

    const int backing = 2;
    const gfx::Rect area(100, 50, 10, 5);
    const int width = area.w * backing, height = area.h * backing;
    std::vector<uint8_t> screen(size_t(width) * height * 4, 0);
    CGColorSpaceRef srgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef cg = CGBitmapContextCreate(screen.data(), width, height, 8, width * 4, srgb,
                                            CGBitmapInfo(kCGImageAlphaPremultipliedLast) | kCGBitmapByteOrder32Big);
    CGContextScaleCTM(cg, backing, backing);
    const gfx::Rect pictureRect(102, 51, 4, 2);
    const gfx::Rect clip(100, 50, 5, 5);
    paintPreview(cg, area, pictureImage, pictureRect, marksImage, pictureRect, { clip });
    CGContextRelease(cg);
    CGColorSpaceRelease(srgb);
    CGImageRelease(pictureImage);
    CGImageRelease(marksImage);

    bool ok = true;
    std::string where;
    for (int y = 0; y < height && ok; ++y) {
      for (int x = 0; x < width && ok; ++x) {
        const double px = area.x + (x + 0.5) / backing, py = area.y + (y + 0.5) / backing;
        const bool inClip = clip.contains(gfx::Point(int(px), int(py)));
        const bool inPicture = pictureRect.contains(gfx::Point(int(px), int(py)));
        const bool inMark = inPicture && int(px) == pictureRect.x && int(py) == pictureRect.y;
        uint32_t expected = 0;
        if (inClip && inMark)
          expected = 0x00ff00ff;
        else if (inClip && inPicture)
          expected = 0xff0000ff;
        const uint8_t* p = screen.data() + (size_t(y) * width + x) * 4;
        const uint32_t actual = uint32_t(p[0]) << 24 | uint32_t(p[1]) << 16 | uint32_t(p[2]) << 8 | p[3];
        if (actual != expected) {
          ok = false;
          char text[96];
          snprintf(text, sizeof(text), " (device pixel %d,%d: %08x, expected %08x)", x, y, actual, expected);
          where = text;
        }
      }
    }
    expect(ok, "the presenter draws the picture and marks inside the visible region" + where);
  }
#endif

  std::cout << failures << " failed\n";
  return failures ? 1 : 0;
}
