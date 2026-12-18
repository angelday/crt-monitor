#pragma once

#include "gfx/rect.h"
#include "os/surface.h"

#include <CoreGraphics/CoreGraphics.h>
#include <vector>

namespace app::crt {
CGImageRef createPreviewImage(os::Surface& surface);
// Draws into a context whose origin is area's top-left corner, flipped as AppKit views are not: rectangles are
// top-left-origin points. marks may be null.
void paintPreview(CGContextRef context,
                  const gfx::Rect& area,
                  CGImageRef picture,
                  const gfx::Rect& pictureRect,
                  CGImageRef marks,
                  const gfx::Rect& marksRect,
                  const std::vector<gfx::Rect>& clips);
} // namespace app::crt
