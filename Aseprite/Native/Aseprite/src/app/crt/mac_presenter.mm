#include "app/crt/mac_drawing.h"
#include "app/crt/mac_presenter.h"
#include "include/utils/mac/SkCGUtils.h"
#include "os/skia/skia_surface.h"

#import <AppKit/AppKit.h>

@interface CRTPreviewPlane : NSView {
@public
  CGImageRef picture;
  CGImageRef marks;
  gfx::Rect pictureRect, marksRect, area;
  std::vector<gfx::Rect> clips;
  std::function<void()> backingChanged;
}
@end

@implementation CRTPreviewPlane
- (NSView*)hitTest:(NSPoint)point
{
  return nil;
}
- (BOOL)isAccessibilityElement
{
  return NO;
}
- (void)viewDidChangeBackingProperties
{
  [super viewDidChangeBackingProperties];
  if (backingChanged)
    backingChanged();
}
- (void)dealloc
{
  if (picture)
    CGImageRelease(picture);
  if (marks)
    CGImageRelease(marks);
}
- (void)drawRect:(NSRect)dirty
{
  CGContextRef ctx = NSGraphicsContext.currentContext.CGContext;
  CGContextClearRect(ctx, dirty);
  if (!picture)
    return;
  app::crt::paintPreview(ctx, area, picture, pictureRect, marks, marksRect, clips);
}
@end

namespace app::crt {

CGImageRef createPreviewImage(os::Surface& surface)
{
  CGColorSpaceRef srgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  CGImageRef image = SkCreateCGImageRefWithColorspace(static_cast<os::SkiaSurface&>(surface).bitmap(), srgb);
  CGColorSpaceRelease(srgb);
  return image;
}

void paintPreview(CGContextRef ctx,
                  const gfx::Rect& area,
                  CGImageRef picture,
                  const gfx::Rect& pictureRect,
                  CGImageRef marks,
                  const gfx::Rect& marksRect,
                  const std::vector<gfx::Rect>& clips)
{
  auto local = [&](const gfx::Rect& rect) {
    return CGRectMake(rect.x - area.x, area.y2() - rect.y2(), rect.w, rect.h);
  };
  // Enlarged pixels stay sharp; a reduced picture is filtered.
  auto draw = [&](CGImageRef image, const gfx::Rect& rect) {
    const CGRect dest = local(rect);
    const CGSize pixels = CGContextConvertSizeToDeviceSpace(ctx, dest.size);
    const bool minify = std::abs(pixels.height) + 0.01 < CGImageGetHeight(image);
    CGContextSetInterpolationQuality(ctx, minify ? kCGInterpolationHigh : kCGInterpolationNone);
    CGContextDrawImage(ctx, dest, image);
  };
  CGContextSaveGState(ctx);
  CGContextBeginPath(ctx);
  for (const auto& clip : clips)
    CGContextAddRect(ctx, local(clip));
  CGContextClip(ctx);
  CGContextSetGrayFillColor(ctx, 0, 1);
  CGContextFillRect(ctx, local(pictureRect));
  draw(picture, pictureRect);
  if (marks)
    draw(marks, marksRect);
  CGContextRestoreGState(ctx);
}

int backingScale(void* handle)
{
  NSWindow* window = (__bridge NSWindow*)handle;
  return std::max(1, int(std::lround(window.backingScaleFactor)));
}

struct MacPresenter::Impl {
  CRTPreviewPlane* view = [[CRTPreviewPlane alloc] initWithFrame:NSZeroRect];
  os::SurfaceRef picture, marks;
};

MacPresenter::MacPresenter(std::function<void()> backingChanged) : m(new Impl)
{
  m->view->backingChanged = std::move(backingChanged);
  m->view.wantsLayer = YES;
}

MacPresenter::~MacPresenter()
{
  m->view->backingChanged = {};
  hide();
}

void MacPresenter::hide()
{
  [m->view removeFromSuperview];
}

void MacPresenter::show(void* handle,
                        const os::SurfaceRef& picture,
                        const gfx::Rect& pictureRect,
                        const os::SurfaceRef& marks,
                        const gfx::Rect& marksRect,
                        const std::vector<gfx::Rect>& visible)
{
  if (visible.empty() || !picture) {
    hide();
    return;
  }
  NSView* parent = ((__bridge NSWindow*)handle).contentView;
  CRTPreviewPlane* view = m->view;
  bool changed = false;
  if (m->picture != picture) {
    CGImageRef next = createPreviewImage(*picture.get());
    if (!next) {
      hide();
      return;
    }
    if (view->picture)
      CGImageRelease(view->picture);
    view->picture = next;
    m->picture = picture;
    changed = true;
  }
  if (m->marks != marks) {
    if (view->marks)
      CGImageRelease(view->marks);
    view->marks = marks ? createPreviewImage(*marks.get()) : nullptr;
    m->marks = marks;
    changed = true;
  }
  if (view->pictureRect != pictureRect || view->marksRect != marksRect || view->clips != visible) {
    view->pictureRect = pictureRect;
    view->marksRect = marksRect;
    view->clips = visible;
    view->area = visible.front();
    for (const auto& rect : visible)
      view->area |= rect;
    changed = true;
  }
  const auto& r = view->area;
  NSRect frame = NSMakeRect(r.x, NSHeight(parent.bounds) - r.y2(), r.w, r.h);
  if (view.superview != parent) {
    [view removeFromSuperview];
    [parent addSubview:view];
    changed = true;
  }
  if (!NSEqualRects(view.frame, frame)) {
    view.frame = frame;
    changed = true;
  }
  if (changed)
    [view setNeedsDisplay:YES];
}

} // namespace app::crt
