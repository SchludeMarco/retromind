/* The flight through a room: a photo and its nearness (1 = back wall, more =
   nearer), seen by a camera that has moved. For every pixel of the picture the
   ray is followed from near to far until it meets something.
   gcc -O3 -march=native -ffast-math -shared -fPIC -fopenmp fly.c -o fly.so -lm */
#include <math.h>
#include <stdint.h>
static inline float at(const uint8_t *d, int W, int H, float x, float y) {
  int xi = x < 0 ? 0 : x > W - 1 ? W - 1 : (int)x, yi = y < 0 ? 0 : y > H - 1 ? H - 1 : (int)y;
  return d[yi * W + xi] * (2.5f / 255.f);
}
/* px, py: what the still camera looks at; cx, cy, cz: how far it moved (cz: 1 = up to the wall). */
void fly(const uint8_t *img, const uint8_t *near_, int W, int H, uint8_t *out, int w, int h, float unit, float px, float py, float cx, float cy, float cz) {
  float top = cz > 0.38f ? 0.96f / cz : 2.5f;
  if (top > 2.5f) top = 2.5f;
#pragma omp parallel for schedule(dynamic, 16)
  for (int y = 0; y < h; y++)
    for (int x = 0; x < w; x++) {
      float qx = (x - w * 0.5f + 0.5f) * unit, qy = (y - h * 0.5f + 0.5f) * unit;
      float n = top, step = 0.03f, X = 0, Y = 0;
      for (; n > 0.95f; n -= step) {
        float k = 1.f - cz * n;
        X = px + qx * k + cx * n; Y = py + qy * k + cy * n;
        if (at(near_, W, H, X, Y) >= n - step * 0.5f) break;
      }
      if (X < 0) X = 0; if (Y < 0) Y = 0;
      if (X > W - 1.01f) X = W - 1.01f; if (Y > H - 1.01f) Y = H - 1.01f;
      int xi = (int)X, yi = (int)Y; float fx = X - xi, fy = Y - yi;
      const uint8_t *p = img + 3 * (yi * W + xi), *q = p + 3 * W;
      for (int c = 0; c < 3; c++)
        out[3 * (y * w + x) + c] = (uint8_t)((p[c] * (1 - fx) + p[c + 3] * fx) * (1 - fy) + (q[c] * (1 - fx) + q[c + 3] * fx) * fy + 0.5f);
    }
}
