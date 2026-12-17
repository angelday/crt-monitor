#pragma once

// CRT Monitor's pictures, shared by the live monitor view and the plugin's in-process renders. This header stays
// C++17 for Aseprite; monitor_frame.cpp is C++20 and the only part that includes CRTDisplayKit.

#include <cstdint>
#include <string>
#include <vector>

namespace app::crt {

// The monitor's settings for one document, as the plugin passes them. VICE's values are on VICE's resource scales
// and MAME's are rounded to two decimals, as the plugin writes them for the helper.
struct MonitorSettings {
  bool mame = false;
  int scale = 2;
  bool trueAspect = true;
  bool doubleWidth = false;
  bool managedPalette = false;
  int viceBrightness = 1000;
  int viceContrast = 1250;
  int viceSaturation = 1250;
  std::string viciiModel = "8565";
  std::string pixelAspect = "square";
  bool curvature = false;
  double mameBrightness = 1;
  double mameContrast = 1;
  double mameSaturation = 1;

  bool operator==(const MonitorSettings& other) const;
  bool operator!=(const MonitorSettings& other) const { return !(*this == other); }
};

// RGBA bytes with straight alpha, rows top first.
struct RGBAImage {
  int width = 0;
  int height = 0;
  std::vector<uint8_t> rgba;

  bool operator==(const RGBAImage& other) const
  {
    return width == other.width && height == other.height && rgba == other.rgba;
  }
};

// What the plugin's makeActiveFrameImage and performRenderImage hand the helper for a composite: the picture,
// doubled for 2:1 pixels and opaque for VICE, or the composite to show without CRT processing.
struct MonitorSource {
  RGBAImage image;
  bool raw = false;
  std::string reason;
};

// composite is the frame without annotation layers, its visible reference cels drawn as the plugin draws them.
// indices is the same frame composited into an indexed image, empty unless the document's palette is managed and no
// reference cel changes the frame; transparentIndex marks its empty pixels.
MonitorSource prepareMonitorSource(const RGBAImage& composite,
                                   const std::vector<uint8_t>& indices,
                                   int transparentIndex,
                                   const MonitorSettings& settings);

// The size of the plugin's unprocessed preview: the picture at the monitor's scale, narrowed to VICE's PAL aspect
// as its window rounds it.
void rawPreviewSize(int width, int height, const MonitorSettings& settings, int& outWidth, int& outHeight);

struct RenderedFrame {
  RGBAImage image;
  // The helper's output size: the frame's size in points.
  int pointWidth = 0;
  int pointHeight = 0;
};

// `crtdisplaykit --render` as the plugin runs it (Cpp/CLI/CLI.cpp runRender), for the pixels it would save as the
// input PNG, drawn backingScale device pixels per point. Throws std::runtime_error when the helper would fail.
RenderedFrame renderLikeHelper(const RGBAImage& source, const MonitorSettings& settings, int backingScale);

// `crtdisplaykit input.png indexed.pam` as the plugin runs it for clash checks: canonical indices, 16 where
// transparent. Throws std::runtime_error when the helper would fail.
std::vector<uint8_t> indexedLikeHelper(const RGBAImage& source);

// `crtdisplaykit --palette` as the plugin runs it for VICE's settings: sixteen 16x20 swatches of the display palette.
// Throws std::runtime_error when the helper would fail.
RGBAImage displayPaletteLikeHelper(const MonitorSettings& settings);

// Whether a render at backing scales above 1 is too slow to follow a brush stroke.
inline bool rendersSlowly(const MonitorSettings& settings) { return settings.mame; }

} // namespace app::crt
