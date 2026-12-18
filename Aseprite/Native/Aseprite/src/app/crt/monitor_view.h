#pragma once

// The CRT Monitor's live picture: a dialog widget that composites the document on every edit, renders it through
// CRTDisplayKit off the UI thread, and lets the user zoom and pan it like Aseprite's Preview. The plugin draws its
// marks over it through PaintOverlay.

#include "app/crt/monitor_frame.h"
#include "app/doc_observer.h"
#include "app/ui/editor/editor_observer.h"
#include "doc/frame.h"
#include "doc/object_id.h"
#include "gfx/point.h"
#include "gfx/rect.h"
#include "obs/connection.h"
#include "obs/signal.h"
#include "os/surface.h"
#include "render/zoom.h"
#include "ui/timer.h"
#include "ui/widget.h"

#include <condition_variable>
#include <functional>
#include <memory>
#include <mutex>
#include <optional>
#include <set>
#include <thread>
#include <vector>

namespace doc {
class Sprite;
}


namespace app {
class Doc;
class Editor;
namespace script {
class GraphicsContext;
}

namespace crt {

class MacPresenter;

// The document's frame as the monitor reads it, without the layers it leaves out.
struct MonitorComposite {
  RGBAImage rgb;
  std::vector<uint8_t> indices; // Only for a managed palette, when no reference cel changes the frame.
  int transparentIndex = 16;
  // Only for a frame without CRT processing whose visible reference cels hold more pixels than their place on the
  // canvas: the frame drawn as Aseprite's editor draws it at a zoom that keeps those pixels, over black.
  std::optional<RGBAImage> detail;
};
// With an editor, the composite also holds what that editor shows before the document does: the stroke being drawn
// and the extra cel (the brush preview, pixels being moved, text being typed).
MonitorComposite composeMonitorFrame(const doc::Sprite* sprite,
                                     doc::frame_t frame,
                                     const std::set<doc::ObjectId>& excluded,
                                     const MonitorSettings& settings,
                                     Editor* editor = nullptr);

// The plugin's unprocessed preview: the picture resized nearest-neighbor, over black.
RGBAImage rawPreview(const MonitorSource& source, const MonitorSettings& settings);

// Renders the newest job on its own thread. A slow renderer draws a 1x draft first and its full frame once no newer
// job has arrived for idleDelay, so the picture follows a brush stroke.
class RenderWorker {
public:
  struct Job {
    RGBAImage source;
    MonitorSettings settings;
    int backing = 1;
    uint64_t serial = 0;
  };
  struct Result {
    RenderedFrame frame;
    int backing = 1;
    uint64_t serial = 0;
    bool draft = false;
    std::string error;
  };

  // deliver runs on the worker's thread.
  explicit RenderWorker(std::function<void(Result)> deliver, int idleDelayMs = 150);
  ~RenderWorker();
  void submit(Job job);

private:
  void run();

  std::function<void(Result)> m_deliver;
  int m_idleDelayMs;
  std::mutex m_mutex;
  std::condition_variable m_wake;
  std::optional<Job> m_job;
  bool m_stop = false;
  std::thread m_thread;
};

// Zoom and pan over a picture of a given size in points. The center is the picture point under the view's center.
struct MonitorNavigation {
  render::Zoom zoom = render::Zoom(1, 1);
  gfx::PointF center;

  void reset(const gfx::Size& picture);
  // Where the picture lies in a view of the given size, in points, rounded to whole points.
  gfx::Rect pictureRect(const gfx::Size& view, const gfx::Size& picture) const;
  // Zooms keeping the picture point under `point` (view points) in place.
  void zoomAt(const render::Zoom& newZoom, const gfx::PointF& point, const gfx::Size& view);
  // Zooms between the render's own size (1) and 32 times it. A pinch builds up in the internal scale until it
  // reaches the next step, as in the editor. Returns whether the picture moved.
  bool zoomTo(render::Zoom newZoom, const gfx::PointF& point, const gfx::Size& view, const gfx::Size& picture);
  void panBy(const gfx::PointF& viewDelta, const gfx::Size& picture, const gfx::Size& view);
  // Centers on a picture point as far as clamp allows. Returns whether the picture moved.
  bool centerOn(const gfx::PointF& point, const gfx::Size& picture, const gfx::Size& view);
  // Where a point on the sprite's canvas lies in the picture.
  static gfx::PointF picturePoint(const gfx::PointF& spritePoint, const gfx::Size& sprite, const gfx::Size& picture);
  // Aseprite's editors' scroll limits, the Preview's among them: a picture more than half the view's size moves until
  // an edge reaches the view's center, and a smaller one moves anywhere it stays whole.
  void clamp(const gfx::Size& picture, const gfx::Size& view);
};

// The picture's placement in the overlay context the plugin paints: the plugin's render, in points, scaled by
// scaleX and scaleY from (x, y).
struct OverlayGeometry {
  double x = 0;
  double y = 0;
  double width = 0;
  double height = 0;
  double scaleX = 1;
  double scaleY = 1;
};

class MonitorView : public ui::Widget,
                    public DocObserver,
                    public EditorObserver {
public:
  static ui::WidgetType Type();

  // points is the picture's size as the plugin's own render has it; the view starts that size, at 1x.
  MonitorView(Doc* doc, Editor* source, const gfx::Size& points);
  ~MonitorView();

  // Settings, the layers to leave out, whether to follow edits, a one-time refresh while it does not, the frame to
  // show when no editor drives it, and the size of the plugin's render.
  // Back to the render's own size, centered.
  void resetZoom();
  // Center, as the Preview window's Center button: the view centers on what the editor that opened it shows, each
  // time that editor scrolls. A drag that moves the view turns it off and says so through CenterChanged.
  void setCenter(bool center);
  obs::signal<void(bool)> CenterChanged;
  void configure(const MonitorSettings& settings,
                 std::set<doc::ObjectId> excluded,
                 bool live,
                 bool refresh,
                 doc::frame_t frame,
                 const gfx::Size& points);

  // Calls PaintOverlay again, for Dialog:repaint().
  void repaintOverlay();

  obs::signal<void(script::GraphicsContext&, const OverlayGeometry&)> PaintOverlay;

private:
  struct Shared {
    MonitorView* view = nullptr;
  };

  bool onProcessMessage(ui::Message* msg) override;
  void onPaint(ui::PaintEvent& ev) override;
  void onResize(ui::ResizeEvent& ev) override;
  void onSizeHint(ui::SizeHintEvent& ev) override;

  // DocObserver
  void onCloseDocument(Doc* doc) override;
  void onGeneralUpdate(DocEvent& ev) override { changed(); }
  void onSpritePixelsModified(DocEvent& ev) override { changed(); }
  void onImagePixelsModified(DocEvent& ev) override { changed(); }
  void onExposeSpritePixels(DocEvent& ev) override { changed(); }
  void onPaletteChanged(DocEvent& ev) override { changed(); }
  void onAfterLayerVisibilityChange(DocEvent& ev) override { changed(); }
  void onLayerOpacityChange(DocEvent& ev) override { changed(); }
  void onLayerBlendModeChange(DocEvent& ev) override { changed(); }
  void onLayerRestacked(DocEvent& ev) override { changed(); }
  void onAddLayer(DocEvent& ev) override { changed(); }
  void onAfterRemoveLayer(DocEvent& ev) override { changed(); }
  void onAddCel(DocEvent& ev) override { changed(); }
  void onAfterRemoveCel(DocEvent& ev) override { changed(); }
  void onCelMoved(DocEvent& ev) override { changed(); }
  void onCelCopied(DocEvent& ev) override { changed(); }
  void onCelFrameChanged(DocEvent& ev) override { changed(); }
  void onCelPositionChanged(DocEvent& ev) override { changed(); }
  void onCelOpacityChange(DocEvent& ev) override { changed(); }
  void onCelZIndexChange(DocEvent& ev) override { changed(); }
  void onSpriteSizeChanged(DocEvent& ev) override { changed(); }
  void onPixelFormatChanged(DocEvent& ev) override { changed(); }
  void onSpriteTransparentColorChanged(DocEvent& ev) override { changed(); }

  // EditorObserver
  void onDestroyEditor(Editor* editor) override;
  void onAfterFrameChanged(Editor* editor) override;
  void onAfterLayerChanged(Editor* editor) override;
  void onScrollChanged(Editor* editor) override;

  void changed();
  void update();
  int backingScale();
  double pointScale();
  gfx::Size viewPoints();
  void showFrame(os::SurfaceRef surface, const gfx::Size& points, int backing, uint64_t serial);
  void delivered(RenderWorker::Result result);
  void geometryChanged();
  // With Center on, centers on the middle of what the source editor shows, as the Preview does.
  void followEditor();
  void detach();
#ifdef __APPLE__
  void syncPresenter();
#endif

  Doc* m_doc;
  Editor* m_source;
  doc::frame_t m_frame = 0;
  MonitorSettings m_settings;
  std::set<doc::ObjectId> m_excluded;
  bool m_live = true;
  bool m_refresh = true;
  bool m_dirty = true;
  gfx::Size m_declared;

  // The last composite and what it was rendered for.
  std::optional<MonitorComposite> m_composite;
  MonitorSettings m_renderedSettings;
  int m_renderedBacking = 0;
  uint64_t m_serial = 0;
  uint64_t m_shownSerial = 0;

  // The frame on screen.
  os::SurfaceRef m_output;
  gfx::Size m_points;
  int m_outputBacking = 1;

  MonitorNavigation m_nav;
  bool m_center = true;
  bool m_dragging = false;
  gfx::Point m_dragStart;
  gfx::PointF m_dragCenter;

  // The plugin's marks over the visible part of the picture, in points relative to the view.
  os::SurfaceRef m_overlay;
  gfx::Rect m_overlayRect;

  ui::Timer m_retry;
  std::shared_ptr<Shared> m_shared;
  std::unique_ptr<RenderWorker> m_worker;
#ifdef __APPLE__
  std::unique_ptr<MacPresenter> m_presenter;
  obs::scoped_connection m_flip;
#endif
};

} // namespace crt
} // namespace app
