#pragma once

#include "gfx/rect.h"
#include "os/surface.h"

#include <functional>
#include <memory>
#include <vector>

namespace app::crt {
int backingScale(void* window);

// Shows the monitor's picture at the window's device resolution in a native view over Aseprite's own pixels.
class MacPresenter {
public:
  explicit MacPresenter(std::function<void()> backingChanged);
  ~MacPresenter();
  void hide();
  // Rectangles are top-left-origin Cocoa points in the native window. The picture fills pictureRect, the plugin's
  // marks fill marksRect over it, and nothing is drawn outside the visible rectangles.
  void show(void* window,
            const os::SurfaceRef& picture,
            const gfx::Rect& pictureRect,
            const os::SurfaceRef& marks,
            const gfx::Rect& marksRect,
            const std::vector<gfx::Rect>& visible);

private:
  struct Impl;
  std::unique_ptr<Impl> m;
};
} // namespace app::crt
