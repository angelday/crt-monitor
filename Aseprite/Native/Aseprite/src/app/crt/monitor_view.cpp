#ifdef HAVE_CONFIG_H
  #include "config.h"
#endif

#include "app/crt/monitor_view.h"

#include "app/app.h"
#include "app/doc.h"
#include "app/doc_access.h"
#include "app/extra_cel.h"
#include "app/pref/preferences.h"
#include "app/script/graphics_context.h"
#include "app/tools/active_tool.h"
#include "app/tools/tool.h"
#include "app/tools/tool_box.h"
#include "app/ui/editor/editor.h"
#include "app/ui/editor/editor_render.h"
#include "app/ui/keyboard_shortcuts.h"
#include "app/util/expand_cel_canvas.h"
#include "base/log.h"
#include "doc/algorithm/resize_image.h"
#include "doc/cel.h"
#include "doc/image.h"
#include "doc/image_ref.h"
#include "doc/layer.h"
#include "doc/pixel_ratio.h"
#include "doc/primitives.h"
#include "doc/sprite.h"
#include "gfx/region.h"
#include "os/paint.h"
#include "os/sampling.h"
#include "os/surface_format.h"
#include "os/system.h"
#include "render/projection.h"
#include "render/render.h"
#include "ui/before_display_flip.h"
#include "ui/display.h"
#include "ui/graphics.h"
#include "ui/manager.h"
#include "ui/message.h"
#include "ui/paint_event.h"
#include "ui/resize_event.h"
#include "ui/size_hint_event.h"
#include "ui/system.h"
#include "ui/window.h"

#ifdef __APPLE__
  #include "app/crt/mac_presenter.h"
#endif

#include <algorithm>
#include <chrono>
#include <cmath>

namespace app::crt {

// MARK: Frames

namespace {

// Calls visit for each reference cel the plugin draws: on a visible reference layer that is not left out, in visible
// groups.
template<typename Visit>
void visitVisibleReferences(const doc::LayerGroup* group,
                            const std::set<doc::ObjectId>& excluded,
                            doc::frame_t frame,
                            Visit&& visit)
{
  for (const doc::Layer* layer : group->layers()) {
    if (!layer->isVisible() || excluded.count(layer->id()))
      continue;
    if (layer->isGroup()) {
      visitVisibleReferences(static_cast<const doc::LayerGroup*>(layer), excluded, frame, visit);
    }
    else if (layer->isReference()) {
      if (const doc::Cel* cel = layer->cel(frame))
        visit(cel);
    }
  }
}

RGBAImage rgbaOf(const doc::Image* image)
{
  const int w = image->width(), h = image->height();
  RGBAImage result{ w, h, std::vector<uint8_t>(size_t(w) * h * 4) };
  for (int y = 0; y < h; ++y) {
    auto row = reinterpret_cast<const uint32_t*>(image->getPixelAddress(0, y));
    uint8_t* out = result.rgba.data() + size_t(y) * w * 4;
    for (int x = 0; x < w; ++x, out += 4) {
      out[0] = doc::rgba_getr(row[x]);
      out[1] = doc::rgba_getg(row[x]);
      out[2] = doc::rgba_getb(row[x]);
      out[3] = doc::rgba_geta(row[x]);
    }
  }
  return result;
}

// An image's pixels drawn over the monitor's black.
RGBAImage overBlack(const doc::Image* image)
{
  RGBAImage result = rgbaOf(image);
  for (size_t i = 0; i < result.rgba.size(); i += 4) {
    const unsigned a = result.rgba[i + 3];
    for (size_t c = 0; c < 3; ++c)
      result.rgba[i + c] = uint8_t((result.rgba[i + c] * a + 127) / 255);
    result.rgba[i + 3] = 255;
  }
  return result;
}

// A render that composites the document as the monitor reads it: Aseprite's new blending and group composition, the
// left-out layers hidden and, with an editor, what that editor shows before the document does.
struct MonitorRender {
  render::Render render;
  // Holds the layer being drawn on while it renders.
  doc::ImageRef strokeLayer;

  MonitorRender(const doc::Sprite* sprite,
                doc::frame_t frame,
                const std::set<doc::ObjectId>& excluded,
                Editor* editor)
  {
    render.setNewBlend(true);
    render.setComposeGroups(Preferences::instance().experimental.composeGroups());
    if (!excluded.empty())
      render.setLayerFilter([&excluded](const doc::Layer* layer) { return excluded.count(layer->id()) == 0; });
    if (!editor)
      return;
    // As the editor composites them: its tool loop's image in place of the layer being drawn on, and the extra cel
    // over the editor's layer. The tool loop's image holds the layer's pixels only where the stroke has been, since
    // the editor repaints only those areas, so the view takes the rest from the cel.
    const auto& stroke = Editor::renderEngine().previewImage();
    if (stroke && stroke->layer && stroke->layer->sprite() == sprite && stroke->frame == frame) {
      strokeLayer = ExpandCelCanvas::wholeDestCanvas(stroke->image);
      render.setPreviewImage(stroke->layer, stroke->frame, strokeLayer ? strokeLayer.get() : stroke->image,
                             stroke->tileset, stroke->pos, stroke->blendMode);
    }
    const ExtraCelRef extra = static_cast<const Doc*>(sprite->document())->extraCel();
    if (extra && extra->type() != render::ExtraType::NONE && editor->sprite() == sprite) {
      render.setExtraImage(extra->type(), extra->cel(), extra->image(), extra->blendMode(), editor->layer(),
                           editor->frame());
    }
  }
};

// The largest picture the view renders for an unprocessed frame's reference detail.
constexpr double kDetailPixels = 4 * 1024 * 1024;

// The zoom, in whole steps of the picture's pixels (2:1 pixels counted twice in width), at which drawing the frame
// keeps every pixel of its visible reference cels that hold more pixels than their place on the canvas, within
// kDetailPixels; 0 when that is no more than the monitor's scale.
int detailZoom(const doc::Sprite* sprite,
               doc::frame_t frame,
               const std::set<doc::ObjectId>& excluded,
               const MonitorSettings& settings)
{
  const int ratio = settings.doubleWidth ? 2 : 1;
  double density = 0;
  visitVisibleReferences(sprite->root(), excluded, frame, [&](const doc::Cel* cel) {
    const doc::Image* image = cel->image();
    const gfx::Rect place = cel->bounds();
    if (image->width() <= place.w && image->height() <= place.h)
      return;
    const gfx::RectF bounds = cel->boundsF();
    density = std::max({ density, image->width() / (double(bounds.w) * ratio), image->height() / double(bounds.h) });
  });
  const double pixels = double(sprite->width()) * ratio * sprite->height();
  const int zoom = std::min(int(std::ceil(density - 1e-9)), int(std::sqrt(kDetailPixels / pixels)));
  return zoom > settings.scale ? zoom : 0;
}

} // namespace

MonitorComposite composeMonitorFrame(const doc::Sprite* sprite,
                                     doc::frame_t frame,
                                     const std::set<doc::ObjectId>& excluded,
                                     const MonitorSettings& settings,
                                     Editor* editor)
{
  // As the plugin's preview composite: its annotation layers left out, and each visible reference cel drawn as an
  // ordinary cel at its place on the canvas, from its own pixels resized there nearest-neighbor.
  const int w = sprite->width(), h = sprite->height();
  const bool indexed = settings.managedPalette && !settings.mame;
  bool references = false;
  visitVisibleReferences(sprite->root(), excluded, frame, [&references](const doc::Cel*) { references = true; });
  // Holds the resized reference images while the render draws them.
  std::vector<doc::ImageRef> placedReferences;
  MonitorRender monitor(sprite, frame, excluded, editor);
  render::Render& render = monitor.render;

  if (references) {
    render.setCelSource([&placedReferences](const doc::Layer* layer,
                                            const doc::Cel* cel,
                                            const doc::Image*& image,
                                            gfx::RectF& bounds) {
      if (!layer->isReference() || image != cel->image())
        return;
      const gfx::Rect place = cel->bounds();
      if (image->width() != place.w || image->height() != place.h) {
        doc::ImageRef placed(doc::Image::create(image->pixelFormat(), place.w, place.h));
        placed->setMaskColor(image->maskColor());
        doc::algorithm::resize_image(const_cast<doc::Image*>(image), placed.get(),
                                     doc::algorithm::RESIZE_METHOD_NEAREST_NEIGHBOR, nullptr, nullptr,
                                     image->maskColor());
        image = placed.get();
        placedReferences.push_back(placed);
      }
      bounds = gfx::RectF(place);
    });
  }

  MonitorComposite result;
  doc::ImageRef rgb(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, w, h)));
  doc::clear_image(rgb.get(), 0);
  render.setRefLayersVisiblity(references);
  render.renderSprite(rgb.get(), sprite, frame, gfx::Clip(0, 0, 0, 0, w, h));
  render.setRefLayersVisiblity(false);
  result.rgb = rgbaOf(rgb.get());

  // As the plugin chooses its path: reference cels that change the picture keep their own colors through the RGB
  // composite, so only a frame they leave as it was keeps the managed palette's indices.
  bool referencesShow = false;
  if (references && indexed && sprite->pixelFormat() == doc::IMAGE_INDEXED) {
    doc::ImageRef artwork(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, w, h)));
    doc::clear_image(artwork.get(), 0);
    render.renderSprite(artwork.get(), sprite, frame, gfx::Clip(0, 0, 0, 0, w, h));
    referencesShow = !doc::is_same_image(rgb.get(), artwork.get());
  }

  if (indexed && sprite->pixelFormat() == doc::IMAGE_INDEXED && !referencesShow) {
    doc::ImageRef image(doc::Image::create(doc::ImageSpec(doc::ColorMode::INDEXED, w, h, result.transparentIndex)));
    doc::clear_image(image.get(), result.transparentIndex);
    render.renderSprite(image.get(), sprite, frame, gfx::Clip(0, 0, 0, 0, w, h));
    result.indices.resize(size_t(w) * h);
    for (int y = 0; y < h; ++y) {
      auto row = image->getPixelAddress(0, y);
      std::copy_n(row, w, result.indices.begin() + size_t(y) * w);
    }
  }

  // An unprocessed frame shows its reference cels as Aseprite's editor draws them, at a zoom that keeps their pixels,
  // rather than enlarged from the document's resolution.
  if (references) {
    const int zoom = detailZoom(sprite, frame, excluded, settings);
    if (zoom > 0 && prepareMonitorSource(result.rgb, result.indices, result.transparentIndex, settings).raw) {
      const int ratio = settings.doubleWidth ? 2 : 1;
      MonitorRender detail(sprite, frame, excluded, editor);
      detail.render.setRefLayersVisiblity(true);
      detail.render.setProjection(render::Projection(doc::PixelRatio(ratio, 1), render::Zoom(zoom, 1)));
      const int dw = w * ratio * zoom, dh = h * zoom;
      doc::ImageRef image(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, dw, dh)));
      doc::clear_image(image.get(), 0);
      detail.render.renderSprite(image.get(), sprite, frame, gfx::Clip(0, 0, 0, 0, dw, dh));
      result.detail = overBlack(image.get());
    }
  }
  return result;
}

RGBAImage rawPreview(const MonitorSource& source, const MonitorSettings& settings)
{
  int width, height;
  rawPreviewSize(source.image.width, source.image.height, settings, width, height);
  doc::ImageRef src(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, source.image.width, source.image.height)));
  for (int y = 0; y < source.image.height; ++y) {
    auto row = reinterpret_cast<uint32_t*>(src->getPixelAddress(0, y));
    const uint8_t* p = source.image.rgba.data() + size_t(y) * source.image.width * 4;
    for (int x = 0; x < source.image.width; ++x, p += 4)
      row[x] = doc::rgba(p[0], p[1], p[2], p[3]);
  }
  // Image:resize's nearest neighbor, then drawn over the monitor's black.
  doc::ImageRef dst(doc::Image::create(doc::ImageSpec(doc::ColorMode::RGB, width, height)));
  doc::algorithm::resize_image(src.get(), dst.get(), doc::algorithm::RESIZE_METHOD_NEAREST_NEIGHBOR, nullptr,
                               nullptr, 0);
  RGBAImage result{ width, height, std::vector<uint8_t>(size_t(width) * height * 4) };
  for (int y = 0; y < height; ++y) {
    auto row = reinterpret_cast<const uint32_t*>(dst->getPixelAddress(0, y));
    uint8_t* out = result.rgba.data() + size_t(y) * width * 4;
    for (int x = 0; x < width; ++x, out += 4) {
      const unsigned a = doc::rgba_geta(row[x]);
      out[0] = uint8_t((doc::rgba_getr(row[x]) * a + 127) / 255);
      out[1] = uint8_t((doc::rgba_getg(row[x]) * a + 127) / 255);
      out[2] = uint8_t((doc::rgba_getb(row[x]) * a + 127) / 255);
      out[3] = 255;
    }
  }
  return result;
}

static os::SurfaceRef surfaceFrom(const RGBAImage& image)
{
  auto system = os::System::instance();
  auto surface = system->makeRgbaSurface(image.width, image.height,
                                         system->makeColorSpace(gfx::ColorSpace::MakeSRGB()));
  os::SurfaceFormatData format;
  surface->getFormat(&format);
  os::SurfaceLock lock(surface.get());
  for (int y = 0; y < image.height; ++y) {
    auto row = reinterpret_cast<uint32_t*>(surface->getData(0, y));
    const uint8_t* p = image.rgba.data() + size_t(y) * image.width * 4;
    for (int x = 0; x < image.width; ++x, p += 4) {
      row[x] = uint32_t(p[0]) << format.redShift | uint32_t(p[1]) << format.greenShift |
               uint32_t(p[2]) << format.blueShift | uint32_t(p[3]) << format.alphaShift;
    }
  }
  return surface;
}

// MARK: Rendering thread

RenderWorker::RenderWorker(std::function<void(Result)> deliver, int idleDelayMs)
  : m_deliver(std::move(deliver))
  , m_idleDelayMs(idleDelayMs)
  , m_thread([this] { run(); })
{
}

RenderWorker::~RenderWorker()
{
  {
    std::lock_guard<std::mutex> lock(m_mutex);
    m_stop = true;
  }
  m_wake.notify_all();
  m_thread.join();
}

void RenderWorker::submit(Job job)
{
  {
    std::lock_guard<std::mutex> lock(m_mutex);
    m_job = std::move(job);
  }
  m_wake.notify_all();
}

void RenderWorker::run()
{
  auto render = [this](const Job& job, int backing, bool draft) {
    Result result;
    result.backing = backing;
    result.serial = job.serial;
    result.draft = draft;
    try {
      result.frame = renderLikeHelper(job.source, job.settings, backing);
    }
    catch (const std::exception& error) {
      result.error = error.what();
    }
    m_deliver(std::move(result));
  };

  std::unique_lock<std::mutex> lock(m_mutex);
  for (;;) {
    m_wake.wait(lock, [this] { return m_stop || m_job.has_value(); });
    if (m_stop)
      return;
    Job job = std::move(*m_job);
    m_job.reset();
    lock.unlock();

    if (job.backing > 1 && rendersSlowly(job.settings)) {
      render(job, 1, true);
      lock.lock();
      // A newer edit replaces this frame before its full render starts.
      if (m_wake.wait_for(lock, std::chrono::milliseconds(m_idleDelayMs),
                          [this] { return m_stop || m_job.has_value(); }))
        continue;
      lock.unlock();
    }
    render(job, job.backing, false);
    lock.lock();
  }
}

// MARK: Navigation

static constexpr double kMaxZoom = 32;

void MonitorNavigation::reset(const gfx::Size& picture)
{
  zoom = render::Zoom(1, 1);
  center = gfx::PointF(picture.w / 2.0, picture.h / 2.0);
}

gfx::Rect MonitorNavigation::pictureRect(const gfx::Size& view, const gfx::Size& picture) const
{
  const double z = zoom.scale();
  return gfx::Rect(int(std::lround(view.w / 2.0 - center.x * z)),
                   int(std::lround(view.h / 2.0 - center.y * z)),
                   std::max(1, int(std::lround(picture.w * z))),
                   std::max(1, int(std::lround(picture.h * z))));
}

void MonitorNavigation::zoomAt(const render::Zoom& newZoom, const gfx::PointF& point, const gfx::Size& view)
{
  const gfx::PointF offset(point.x - view.w / 2.0, point.y - view.h / 2.0);
  const gfx::PointF under(center.x + offset.x / zoom.scale(), center.y + offset.y / zoom.scale());
  zoom = newZoom;
  center = gfx::PointF(under.x - offset.x / zoom.scale(), under.y - offset.y / zoom.scale());
}

bool MonitorNavigation::zoomTo(render::Zoom newZoom,
                               const gfx::PointF& point,
                               const gfx::Size& view,
                               const gfx::Size& picture)
{
  if (newZoom.internalScale() < 1)
    newZoom = render::Zoom(1, 1);
  if (newZoom.scale() > kMaxZoom)
    return false;
  if (newZoom.scale() == zoom.scale()) {
    zoom = newZoom;
    return false;
  }
  zoomAt(newZoom, point, view);
  clamp(picture, view);
  return true;
}

bool MonitorNavigation::centerOn(const gfx::PointF& point, const gfx::Size& picture, const gfx::Size& view)
{
  const gfx::PointF old = center;
  center = point;
  clamp(picture, view);
  return center.x != old.x || center.y != old.y;
}

gfx::PointF MonitorNavigation::picturePoint(const gfx::PointF& spritePoint,
                                            const gfx::Size& sprite,
                                            const gfx::Size& picture)
{
  return gfx::PointF(spritePoint.x * picture.w / sprite.w, spritePoint.y * picture.h / sprite.h);
}

void MonitorNavigation::panBy(const gfx::PointF& viewDelta, const gfx::Size& picture, const gfx::Size& view)
{
  center.x -= viewDelta.x / zoom.scale();
  center.y -= viewDelta.y / zoom.scale();
  clamp(picture, view);
}

void MonitorNavigation::clamp(const gfx::Size& picture, const gfx::Size& view)
{
  using Coord = decltype(center.x);
  const double z = zoom.scale();
  // Editor::calcExtraPadding: the scrollable area pads the picture with half the view, or with what is left of the
  // view beside a picture under half its size.
  const auto axis = [z](Coord c, int pictureLength, int viewLength) {
    const double half = viewLength / (2 * z);
    if (pictureLength * z > viewLength / 2.0)
      return std::clamp(c, Coord(0), Coord(pictureLength));
    return std::clamp(c, Coord(pictureLength - half), Coord(half));
  };
  center.x = axis(center.x, picture.w, view.w);
  center.y = axis(center.y, picture.h, view.h);
}

// MARK: View

ui::WidgetType MonitorView::Type()
{
  static ui::WidgetType type = ui::kGenericWidget;
  if (type == ui::kGenericWidget)
    type = ui::register_widget_type();
  return type;
}

MonitorView::MonitorView(Doc* doc, Editor* source, const gfx::Size& points)
  : ui::Widget(Type())
  , m_doc(doc)
  , m_source(source)
  , m_declared(points)
  , m_points(points)
  , m_retry(50)
  , m_shared(std::make_shared<Shared>())
{
  m_shared->view = this;
  m_doc->add_observer(this);
  if (m_source) {
    m_source->add_observer(this);
    m_frame = m_source->frame();
  }
  m_nav.reset(points);
  m_retry.Tick.connect([this] {
    m_retry.stop();
    invalidate();
  });

  std::weak_ptr<Shared> weak = m_shared;
  m_worker = std::make_unique<RenderWorker>([weak](RenderWorker::Result result) {
    ui::execute_from_ui_thread([weak, result]() mutable {
      if (auto shared = weak.lock(); shared && shared->view)
        shared->view->delivered(std::move(result));
    });
  });
}

MonitorView::~MonitorView()
{
  m_shared->view = nullptr;
  m_worker.reset();
  detach();
#ifdef __APPLE__
  m_flip.disconnect();
  m_presenter.reset();
#endif
}

void MonitorView::detach()
{
  if (m_source) {
    m_source->remove_observer(this);
    m_source = nullptr;
  }
  if (m_doc) {
    m_doc->remove_observer(this);
    m_doc = nullptr;
  }
}

void MonitorView::configure(const MonitorSettings& settings,
                            std::set<doc::ObjectId> excluded,
                            bool live,
                            bool refresh,
                            doc::frame_t frame,
                            const gfx::Size& points)
{
  m_settings = settings;
  m_excluded = std::move(excluded);
  m_live = live;
  m_refresh = m_refresh || refresh;
  if (!m_source)
    m_frame = frame;
  m_declared = points;
  m_dirty = true;
  invalidate();
}

// PreviewEditorWindow::updateUsingEditor with its Center button on: the middle of the part of the canvas the editor
// shows, taken exactly rather than at a pixel's center, so a whole canvas lands in the middle.
void MonitorView::followEditor()
{
  if (!m_center || !m_source || !m_doc || m_points.w <= 0 || m_points.h <= 0)
    return;
  const gfx::Size view = viewPoints();
  if (view.w <= 0 || view.h <= 0)
    return;
  const doc::Sprite* sprite = m_doc->sprite();
  const gfx::Rect visible = m_source->getVisibleSpriteBounds();
  if (visible.isEmpty())
    return;
  const gfx::Point tile = m_source->mainTilePosition();
  const gfx::PointF middle(visible.x - tile.x + visible.w / 2.0, visible.y - tile.y + visible.h / 2.0);
  if (m_nav.centerOn(MonitorNavigation::picturePoint(middle, sprite->size(), m_points), m_points, view))
    geometryChanged();
}

void MonitorView::resetZoom()
{
  m_nav.reset(m_points);
  geometryChanged();
}

void MonitorView::setCenter(bool center)
{
  m_center = center;
  followEditor();
}

void MonitorView::onScrollChanged(Editor* editor)
{
  if (editor == m_source)
    followEditor();
}

void MonitorView::onAfterFrameChanged(Editor* editor)
{
  changed();
  followEditor();
}

void MonitorView::onAfterLayerChanged(Editor* editor)
{
  followEditor();
}

void MonitorView::onCloseDocument(Doc* doc)
{
  if (doc == m_doc)
    detach();
}

void MonitorView::onDestroyEditor(Editor* editor)
{
  if (editor == m_source) {
    m_frame = m_source->frame();
    m_source = nullptr;
  }
}

void MonitorView::changed()
{
  if (!m_live)
    return;
  m_dirty = true;
  invalidate();
}

double MonitorView::pointScale()
{
  if (display())
    return display()->scale();
  return ui::Manager::getDefault()->display()->scale();
}

int MonitorView::backingScale()
{
#ifdef __APPLE__
  if (display() && display()->nativeWindow())
    return crt::backingScale(display()->nativeWindow()->nativeHandle());
#endif
  return 1;
}

gfx::Size MonitorView::viewPoints()
{
  const double s = pointScale();
  return gfx::Size(int(bounds().w * s), int(bounds().h * s));
}

void MonitorView::update()
{
  if (!m_doc)
    return;
  const int backing = backingScale();
  if (!m_dirty && backing == m_renderedBacking)
    return;

  std::optional<MonitorComposite> composite;
  if (m_live || m_refresh || !m_composite) {
    try {
      // As the editor paints: never wait for a document a filter or script holds.
      DocReader reader(m_doc, 0);
      const doc::Sprite* sprite = m_doc->sprite();
      const doc::frame_t frame = std::clamp(m_source ? m_source->frame() : m_frame, doc::frame_t(0),
                                            sprite->lastFrame());
      // A live view shows the stroke and brush preview of the editor showing this document.
      Editor* editor = nullptr;
      if (m_live) {
        editor = m_source;
        if (!editor) {
          Editor* active = Editor::activeEditor();
          if (active && active->document() == m_doc)
            editor = active;
        }
      }
      composite = composeMonitorFrame(sprite, frame, m_excluded, m_settings, editor);
    }
    catch (const LockedDocException&) {
      m_retry.start();
      return;
    }
    m_refresh = false;
  }
  m_dirty = false;

  const bool sameComposite = !composite || (m_composite && composite->rgb == m_composite->rgb &&
                                            composite->indices == m_composite->indices &&
                                            composite->detail == m_composite->detail);
  if (sameComposite && m_output && m_settings == m_renderedSettings && backing == m_renderedBacking)
    return;
  if (composite)
    m_composite = std::move(composite);
  m_renderedSettings = m_settings;
  m_renderedBacking = backing;

  MonitorSource source =
    prepareMonitorSource(m_composite->rgb, m_composite->indices, m_composite->transparentIndex, m_settings);
  const uint64_t serial = ++m_serial;
  if (source.raw) {
    if (m_composite->detail) {
      // The same place as the enlarged picture, with the reference cels' own pixels.
      int width, height;
      rawPreviewSize(source.image.width, source.image.height, m_settings, width, height);
      showFrame(surfaceFrom(*m_composite->detail), gfx::Size(width, height), 1, serial);
      return;
    }
    RGBAImage raw = rawPreview(source, m_settings);
    showFrame(surfaceFrom(raw), gfx::Size(raw.width, raw.height), 1, serial);
    return;
  }
  if (!m_output) {
    // The monitor opens with its picture.
    try {
      RenderedFrame frame = renderLikeHelper(source.image, m_settings, backing);
      showFrame(surfaceFrom(frame.image), gfx::Size(frame.pointWidth, frame.pointHeight), backing, serial);
    }
    catch (const std::exception& error) {
      LOG(ERROR, "CRT Monitor: %s\n", error.what());
    }
    return;
  }
  m_worker->submit(RenderWorker::Job{ std::move(source.image), m_settings, backing, serial });
}

void MonitorView::delivered(RenderWorker::Result result)
{
  if (result.serial < m_shownSerial)
    return;
  if (!result.error.empty()) {
    LOG(ERROR, "CRT Monitor: %s\n", result.error.c_str());
    return;
  }
  showFrame(surfaceFrom(result.frame.image),
            gfx::Size(result.frame.pointWidth, result.frame.pointHeight),
            result.backing,
            result.serial);
}

void MonitorView::showFrame(os::SurfaceRef surface, const gfx::Size& points, int backing, uint64_t serial)
{
  m_shownSerial = serial;
  m_output = std::move(surface);
  m_outputBacking = backing;
  if (points != m_points) {
    if (m_points.w > 0 && m_points.h > 0) {
      m_nav.center.x *= double(points.w) / m_points.w;
      m_nav.center.y *= double(points.h) / m_points.h;
    }
    m_points = points;
    geometryChanged();
  }
  invalidate();
}

void MonitorView::geometryChanged()
{
  m_nav.clamp(m_points, viewPoints());
  repaintOverlay();
  invalidate();
}

void MonitorView::repaintOverlay()
{
  const gfx::Size view = viewPoints();
  const gfx::Rect picture = m_nav.pictureRect(view, m_points);
  const gfx::Rect visible = picture.createIntersection(gfx::Rect(view));
  m_overlay.reset();
  m_overlayRect = visible;
  if (!visible.isEmpty() && m_declared.w > 0 && m_declared.h > 0) {
    auto system = os::System::instance();
    os::SurfaceRef surface =
      system->makeRgbaSurface(visible.w, visible.h, system->makeColorSpace(gfx::ColorSpace::MakeSRGB()));
    surface->clear();
    script::GraphicsContext gc(surface, 1);
    gc.font(font());
    OverlayGeometry geometry;
    geometry.x = picture.x - visible.x;
    geometry.y = picture.y - visible.y;
    geometry.width = picture.w;
    geometry.height = picture.h;
    geometry.scaleX = double(picture.w) / m_declared.w;
    geometry.scaleY = double(picture.h) / m_declared.h;
    PaintOverlay(gc, geometry);
    m_overlay = surface;
  }
  invalidate();
}

void MonitorView::onSizeHint(ui::SizeHintEvent& ev)
{
  const double s = pointScale();
  ev.setSizeHint(gfx::Size(int(std::ceil(m_declared.w / s)), int(std::ceil(m_declared.h / s))));
}

// As the Preview window's resize, which centers on the editor again with Center on.
void MonitorView::onResize(ui::ResizeEvent& ev)
{
  ui::Widget::onResize(ev);
  geometryChanged();
  followEditor();
}

void MonitorView::onPaint(ui::PaintEvent& ev)
{
  ui::Graphics* g = ev.graphics();
  update();
  g->fillRect(gfx::rgba(0, 0, 0), clientBounds());
  if (m_output) {
    // Aseprite's own pixels. On a Mac the presenter shows device pixels over them.
    const double s = pointScale();
    auto ui = [s](const gfx::Rect& r) {
      const int x = int(std::floor(r.x / s)), y = int(std::floor(r.y / s));
      return gfx::Rect(x, y, int(std::ceil(r.x2() / s)) - x, int(std::ceil(r.y2() / s)) - y);
    };
    const os::Sampling nearest(os::Sampling::Filter::Nearest);
    g->drawSurface(m_output.get(), m_output->bounds(), ui(m_nav.pictureRect(viewPoints(), m_points)), nearest,
                   nullptr);
    if (m_overlay) {
      os::Paint paint;
      paint.blendMode(os::BlendMode::SrcOver);
      g->drawSurface(m_overlay.get(), m_overlay->bounds(), ui(m_overlayRect), nearest, &paint);
    }
  }
#ifdef __APPLE__
  if (!m_presenter) {
    m_presenter = std::make_unique<MacPresenter>([this] {
      m_dirty = true;
      invalidate();
    });
    m_flip = ui::beforeDisplayFlip().connect([this] { syncPresenter(); });
  }
#endif
}

#ifdef __APPLE__
void MonitorView::syncPresenter()
{
  ui::Window* win = window();
  if (!m_output || !isVisible() || !win || !win->parent() || !display() || !display()->nativeWindow()) {
    m_presenter->hide();
    return;
  }
  const int s = display()->scale();
  gfx::Region visible;
  getDrawableRegion(visible, kCutTopWindows);
  // Other display layers include the software cursor.
  for (auto layer : display()->layers()) {
    if (layer != display()->backLayer())
      visible -= gfx::Region(layer->bounds());
  }
  const gfx::Point origin(bounds().x * s, bounds().y * s);
  const gfx::Rect picture = m_nav.pictureRect(viewPoints(), m_points).offset(origin);
  const gfx::Rect marks = gfx::Rect(m_overlayRect).offset(origin);
  std::vector<gfx::Rect> clips;
  for (const gfx::Rect& r : visible) {
    const gfx::Rect clip = gfx::Rect(r.x * s, r.y * s, r.w * s, r.h * s).createIntersection(picture);
    if (!clip.isEmpty())
      clips.push_back(clip);
  }
  m_presenter->show(display()->nativeWindow()->nativeHandle(), m_output, picture, m_overlay, marks, clips);
}
#endif

bool MonitorView::onProcessMessage(ui::Message* msg)
{
  const auto local = [this](const gfx::Point& position) {
    const double s = pointScale();
    return gfx::PointF((position.x - bounds().x) * s, (position.y - bounds().y) * s);
  };
  // StateWithWheelBehavior::setZoom: around the pointer, or the view's center with "Zoom from center with scroll
  // wheel".
  const auto zoomTo = [this, &local](render::Zoom zoom, const gfx::Point& position) {
    const gfx::Size view = viewPoints();
    const gfx::PointF point = Preferences::instance().editor.zoomFromCenterWithWheel() ?
                                gfx::PointF(view.w / 2.0, view.h / 2.0) :
                                local(position);
    if (m_nav.zoomTo(zoom, point, view, m_points))
      geometryChanged();
  };

  switch (msg->type()) {
    // NavigateState and ScrollingState: any button drags the picture, and a drag that moves it turns Center off, as
    // PreviewEditorWindow::onScrollChanged unchecks its Center button.
    case ui::kMouseDownMessage: {
      auto mouse = static_cast<ui::MouseMessage*>(msg);
      m_dragging = true;
      m_dragStart = mouse->position();
      m_dragCenter = m_nav.center;
      captureMouse();
      return true;
    }
    case ui::kMouseMoveMessage:
      if (m_dragging && hasCapture()) {
        auto mouse = static_cast<ui::MouseMessage*>(msg);
        const double s = pointScale();
        const gfx::PointF before = m_nav.center;
        m_nav.center = m_dragCenter;
        m_nav.panBy(gfx::PointF((mouse->position().x - m_dragStart.x) * s, (mouse->position().y - m_dragStart.y) * s),
                    m_points, viewPoints());
        if (m_nav.center.x != before.x || m_nav.center.y != before.y) {
          geometryChanged();
          if (m_center) {
            m_center = false;
            CenterChanged(false);
          }
        }
        return true;
      }
      break;
    case ui::kMouseUpMessage:
      if (m_dragging) {
        m_dragging = false;
        releaseMouse();
        return true;
      }
      break;
    case ui::kMouseWheelMessage: {
      // StateWithWheelBehavior::onMouseWheel's choice of action. Of its actions the view takes those that move it;
      // the others, which change colors, the brush, or the frame, do nothing here.
      auto mouse = static_cast<ui::MouseMessage*>(msg);
      gfx::Point delta = mouse->wheelDelta();
      double dz = delta.x + delta.y;
      const bool precise = mouse->preciseWheel();
      auto& pref = Preferences::instance().editor;
      enum class Action { None, Zoom, HScroll, VScroll } action = Action::None;
      const tools::Tool* quickTool = App::instance()->activeToolManager()->quickTool();
      if (quickTool && quickTool->getId() == tools::WellKnownInks::Zoom) {
        action = Action::Zoom;
      }
      else if (KeyboardShortcuts::instance()->hasMouseWheelCustomization()) {
        WheelAction wheel = WheelAction::None;
        if (!pref.zoomWithSlide() && precise)
          wheel = WheelAction::VScroll;
        else
          wheel = KeyboardShortcuts::instance()->getWheelActionFromMouseMessage(KeyContext::MouseWheel, msg);
        switch (wheel) {
          case WheelAction::Zoom:    action = Action::Zoom; break;
          case WheelAction::HScroll: action = Action::HScroll; break;
          case WheelAction::VScroll: action = Action::VScroll; break;
          default:                   break;
        }
      }
      else if (mouse->altPressed()) {
        // Foreground or background color.
      }
      else if (pref.zoomWithWheel() && !precise) {
        if (mouse->ctrlPressed()) {
          // Frame with Shift, brush size without.
        }
        else if (delta.x != 0 || mouse->shiftPressed())
          action = Action::HScroll;
        else
          action = Action::Zoom;
      }
      else if (pref.zoomWithSlide() && precise) {
        if (mouse->ctrlPressed()) {
          // Frame with Shift, brush size without.
        }
        else if (std::abs(delta.x) > std::abs(delta.y)) {
          delta.y = 0;
          dz = delta.x;
          action = Action::HScroll;
        }
        else if (mouse->shiftPressed()) {
          delta.x = 0;
          dz = delta.y;
          action = Action::VScroll;
        }
        else {
          delta.x = 0;
          dz = delta.y;
          action = Action::Zoom;
        }
      }
      else if (mouse->ctrlPressed()) {
        action = Action::Zoom;
      }
      else {
        action = (delta.x != 0 || mouse->shiftPressed()) ? Action::HScroll : Action::VScroll;
      }

      if (action == Action::Zoom) {
        if (precise)
          dz = std::clamp(dz / 1.5, -1.0, 1.0);
        zoomTo(render::Zoom::fromLinearScale(m_nav.zoom.linearScale() - int(dz)), mouse->position());
      }
      else if (action != Action::None) {
        if (!precise) {
          if (action == Action::HScroll)
            delta = gfx::Point(int(dz * bounds().w) / 10, 0);
          else
            delta = gfx::Point(0, int(dz * bounds().h) / 10);
        }
        const double s = pointScale();
        m_nav.panBy(gfx::PointF(-delta.x * s, -delta.y * s), m_points, viewPoints());
        geometryChanged();
      }
      return true;
    }
    case ui::kTouchMagnifyMessage: {
      auto touch = static_cast<ui::TouchMessage*>(msg);
      const double scale = m_nav.zoom.internalScale();
      zoomTo(render::Zoom::fromScale(scale + scale * touch->magnification()), touch->position());
      return true;
    }
    case ui::kSetCursorMessage:
      ui::set_mouse_cursor(m_dragging ? ui::kScrollCursor : ui::kArrowCursor);
      return true;
    default: break;
  }
  return ui::Widget::onProcessMessage(msg);
}

} // namespace app::crt
