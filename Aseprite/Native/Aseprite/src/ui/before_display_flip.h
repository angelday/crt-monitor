#pragma once
#include "obs/signal.h"

namespace ui {
// Native child views synchronize visibility after widget painting and before display.
inline obs::signal<void()>& beforeDisplayFlip()
{
  static obs::signal<void()> signal;
  return signal;
}
}
