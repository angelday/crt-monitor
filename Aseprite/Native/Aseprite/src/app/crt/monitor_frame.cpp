#include "app/crt/monitor_frame.h"

#include "crtdisplaykit/C64Import.hpp"
#include "crtdisplaykit/CRTGeomDeluxe.hpp"
#include "crtdisplaykit/CRTRenderer.hpp"
#include "crtdisplaykit/VICE.hpp"

#include <array>
#include <cmath>
#include <optional>
#include <stdexcept>
#include <tuple>
#include <unordered_set>

namespace app::crt {
using namespace crtdisplaykit;

bool MonitorSettings::operator==(const MonitorSettings& o) const
{
  auto fields = [](const MonitorSettings& s) {
    return std::tie(s.mame, s.scale, s.trueAspect, s.doubleWidth, s.managedPalette, s.viceBrightness, s.viceContrast,
                    s.viceSaturation, s.viciiModel, s.pixelAspect, s.curvature, s.mameBrightness, s.mameContrast,
                    s.mameSaturation);
  };
  return fields(*this) == fields(o);
}

namespace {

uint32_t pixel(const std::vector<uint8_t>& rgba, size_t i)
{
  return uint32_t(rgba[i]) | uint32_t(rgba[i + 1]) << 8 | uint32_t(rgba[i + 2]) << 16 | uint32_t(rgba[i + 3]) << 24;
}

// The plugin's doubleHorizontalPixels.
RGBAImage doubledWidth(const RGBAImage& image)
{
  RGBAImage doubled{image.width * 2, image.height, std::vector<uint8_t>(image.rgba.size() * 2)};
  for (size_t i = 0, j = 0; i < image.rgba.size(); i += 4, j += 8) {
    std::copy_n(image.rgba.begin() + i, 4, doubled.rgba.begin() + j);
    std::copy_n(image.rgba.begin() + i, 4, doubled.rgba.begin() + j + 4);
  }
  return doubled;
}

// Premultiplied as Cpp/Sources/Core/PNG.cpp decodes the plugin's input PNG.
std::vector<uint8_t> premultiplied(const RGBAImage& image)
{
  std::vector<uint8_t> bytes = image.rgba;
  for (size_t i = 0; i < bytes.size(); i += 4) {
    const unsigned alpha = bytes[i + 3];
    if (alpha == 255)
      continue;
    for (size_t c = 0; c < 3; ++c)
      bytes[i + c] = uint8_t((bytes[i + c] * alpha + 127) / 255);
  }
  return bytes;
}

VICESettings viceSettings(const MonitorSettings& s)
{
  // The configuration writeVICEConfiguration saves: VICE's defaults for the settings the monitor does not offer.
  VICESettings settings;
  settings.brightness = s.viceBrightness;
  settings.contrast = s.viceContrast;
  settings.saturation = s.viceSaturation;
  auto model = viciiModel(s.viciiModel);
  if (!model)
    throw std::runtime_error("unknown VIC-II model " + s.viciiModel);
  settings.model = *model;
  return settings;
}

CRTGeomDeluxeSettings deluxeSettings(const MonitorSettings& s)
{
  CRTGeomDeluxeSettings settings;
  settings.curvature = s.curvature;
  using Setting = CRTGeomDeluxeSettings::Setting;
  const std::pair<Setting, double> colors[] = {
    { Setting::saturation, s.mameSaturation },
    { Setting::contrast,   s.mameContrast   },
    { Setting::brightness, s.mameBrightness },
  };
  for (const auto& [setting, value] : colors) {
    const auto range = CRTGeomDeluxeSettings::range(setting);
    if (!(value >= range[0] && value <= range[1]))
      throw std::runtime_error("CRT-Geom Deluxe color setting out of range");
    if (value != 1)
      settings[setting] = value;
  }
  return settings;
}

CRTPixelAspect pixelAspect(const std::string& name)
{
  for (const CRTPixelAspectPreset& preset : CRTPixelAspect::presets()) {
    if (name == preset.name)
      return preset.aspect;
  }
  throw std::runtime_error("unknown pixel aspect " + name);
}

C64IndexedImage indexedImage(const C64ImageImportAnalyzer::Analysis& analysis)
{
  if (const auto* image = std::get_if<C64IndexedImage>(&analysis))
    return *image;
  return std::get<C64PaletteMappingProposal>(analysis).acceptedImage();
}

} // namespace

MonitorSource prepareMonitorSource(const RGBAImage& composite,
                                   const std::vector<uint8_t>& indices,
                                   int transparentIndex,
                                   const MonitorSettings& settings)
{
  MonitorSource result;
  const size_t count = size_t(composite.width) * composite.height;
  if (settings.mame) {
    // The helper draws any composite in its own colors over black.
    result.image = composite;
    return result;
  }

  // opaqueRenderCopy and fitsC64Preview on the RGB composite: transparent pixels become black, and a partly
  // transparent pixel or more than sixteen colors shows the composite without CRT processing.
  RGBAImage opaque = composite;
  for (size_t i = 0; i < count && !result.raw; ++i) {
    uint8_t* p = opaque.rgba.data() + i * 4;
    if (p[3] == 0) {
      p[0] = p[1] = p[2] = 0;
      p[3] = 255;
    }
    else if (p[3] != 255) {
      result.raw = true;
      result.reason = "partial transparency at " + std::to_string(i % composite.width) + "," +
                      std::to_string(i / composite.width);
    }
  }
  if (!result.raw) {
    std::unordered_set<uint32_t> colors;
    for (size_t i = 0; i < count * 4; i += 4) {
      colors.insert(pixel(opaque.rgba, i));
      if (colors.size() > 16) {
        result.raw = true;
        break;
      }
    }
    if (result.raw) {
      for (size_t i = 0; i < count * 4; i += 4)
        colors.insert(pixel(opaque.rgba, i));
      result.reason = std::to_string(colors.size()) + " colors (max 16)";
    }
  }

  if (!result.raw && settings.managedPalette && indices.size() == count) {
    // Canonical index identity: the indexed composite with its empty pixels as index 0.
    const auto& palette = canonicalPalette();
    RGBAImage canonical{composite.width, composite.height, std::vector<uint8_t>(count * 4)};
    for (size_t i = 0; i < count; ++i) {
      const int index = indices[i] == transparentIndex ? 0 : indices[i];
      if (index > 15) {
        result.raw = true;
        result.reason = "palette entries beyond the 16 C64 colors";
        break;
      }
      canonical.rgba[i * 4] = palette[index].r;
      canonical.rgba[i * 4 + 1] = palette[index].g;
      canonical.rgba[i * 4 + 2] = palette[index].b;
      canonical.rgba[i * 4 + 3] = 255;
    }
    if (!result.raw)
      opaque = std::move(canonical);
  }
  result.image = result.raw ? composite : std::move(opaque);

  if (settings.doubleWidth)
    result.image = doubledWidth(result.image);
  return result;
}

void rawPreviewSize(int width, int height, const MonitorSettings& settings, int& outWidth, int& outHeight)
{
  outWidth = width * settings.scale;
  outHeight = height * settings.scale;
  if (settings.trueAspect) {
    // VICE's PAL pixel aspect, as its GTK3 window multiplies it in float32.
    const double aspect = double(float(0.93650794));
    outWidth = int(std::ceil(double(float(outWidth * aspect))));
  }
}

RenderedFrame renderLikeHelper(const RGBAImage& source, const MonitorSettings& settings, int backingScale)
{
  std::vector<uint8_t> rgba = premultiplied(source);
  std::optional<CRTPicture> picture;
  try {
    if (settings.mame) {
      // --full-color with --pixel-aspect.
      picture = CRTPicture::rgb(
        CRTRGBImage(source.width, source.height, std::move(rgba), pixelAspect(settings.pixelAspect)));
    }
    else {
      std::optional<C64IndexedImage> c64;
      try {
        auto analysis = C64ImageImportAnalyzer::analyze(rgba, source.width, source.height);
        const auto* proposal = std::get_if<C64PaletteMappingProposal>(&analysis);
        if (!proposal || proposal->hasC64Colors())
          c64 = indexedImage(analysis);
      }
      catch (const C64ImportError& error) {
        if (error.kind() != C64ImportError::Kind::tooManyColors &&
            error.kind() != C64ImportError::Kind::partiallyTransparentPixel)
          throw;
      }
      if (c64) {
        for (size_t i = 3; i < rgba.size(); i += 4) {
          if (rgba[i] == 0)
            throw std::runtime_error("cannot render an image with transparency");
        }
        picture = CRTPicture::c64(std::move(*c64));
      }
      else {
        // Its own colors over black, with square pixels, through VICE.
        picture = CRTPicture::rgb(CRTRGBImage(source.width, source.height, std::move(rgba)));
      }
    }

    const CRTRenderer renderer = settings.mame ? CRTRenderer::crtGeomDeluxe(deluxeSettings(settings)) :
                                                 CRTRenderer::vice(viceSettings(settings));
    const CRTDisplayOutput output = (!settings.mame && !settings.trueAspect) ?
                                      CRTDisplayOutput::squarePixels(settings.scale) :
                                      CRTDisplayOutput::presentation(settings.scale);
    const CRTImageSize points = renderer.renderedSize(output, *picture, 1);
    CRTRenderedImage rendered = renderer.render(*picture, output, backingScale);
    return { RGBAImage{ rendered.width, rendered.height, std::move(rendered.rgba) }, points.width, points.height };
  }
  catch (const std::runtime_error&) {
    throw;
  }
  catch (const std::exception& error) {
    throw std::runtime_error(error.what());
  }
}

std::vector<uint8_t> indexedLikeHelper(const RGBAImage& source)
{
  std::vector<uint8_t> rgba = premultiplied(source);
  try {
    std::vector<uint8_t> indices =
      indexedImage(C64ImageImportAnalyzer::analyze(rgba, source.width, source.height)).indices;
    for (size_t i = 0; i < indices.size(); ++i) {
      if (rgba[i * 4 + 3] == 0)
        indices[i] = 16;
    }
    return indices;
  }
  catch (const std::exception& error) {
    throw std::runtime_error(error.what());
  }
}

RGBAImage displayPaletteLikeHelper(const MonitorSettings& settings)
{
  // Cpp/CLI/CLI.cpp runPalette.
  const std::array<C64RGBColor, 16> palette = viceSettings(settings).displayPalette();
  constexpr int swatchWidth = 16, swatchHeight = 20;
  RGBAImage image{ int(palette.size()) * swatchWidth, swatchHeight, {} };
  image.rgba.resize(size_t(image.width) * image.height * 4);
  for (int y = 0; y < swatchHeight; ++y) {
    for (int x = 0; x < image.width; ++x) {
      const C64RGBColor& color = palette[size_t(x / swatchWidth)];
      uint8_t* p = image.rgba.data() + (size_t(y) * image.width + x) * 4;
      p[0] = color.r;
      p[1] = color.g;
      p[2] = color.b;
      p[3] = 255;
    }
  }
  return image;
}

} // namespace app::crt
