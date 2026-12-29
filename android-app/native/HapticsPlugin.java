package app.vercel.retromind;

import android.content.Context;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

// Vibration straight from Android (Marco, 2026-12-29: "Auch wenn man die App
// neu startet, sollte es direkt vibrieren"). The WebView's own
// navigator.vibrate() stays silent until the page has been touched; this
// doesn't, so the app can rumble the moment it opens. Used by lib/haptics.ts;
// copied into the generated project by .github/workflows/android.yml.
@CapacitorPlugin(name = "RetroHaptics")
public class HapticsPlugin extends Plugin {

    private Vibrator vibrator() {
        return (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
    }

    /** pattern: milliseconds on, off, on, … like navigator.vibrate(). */
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void vibrate(PluginCall call) {
        JSArray pattern = call.getArray("pattern");
        if (pattern == null || pattern.length() == 0) {
            call.reject("pattern missing");
            return;
        }
        try {
            // Android's patterns begin with a pause.
            long[] timings = new long[pattern.length() + 1];
            // Full strength where the motor can be steered (Marco, 2026-12-29:
            // "dürfte ruhig ein bisschen stärker sein").
            int[] strength = new int[timings.length];
            long total = 0;
            for (int i = 0; i < pattern.length(); i++) {
                timings[i + 1] = Math.max(0, Math.min(10000, pattern.getLong(i)));
                strength[i + 1] = i % 2 == 0 ? 255 : 0;
                total += timings[i + 1];
            }
            Vibrator v = vibrator();
            if (total > 0 && v != null && v.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createWaveform(timings, strength, -1));
                } else {
                    v.vibrate(timings, -1);
                }
            }
            call.resolve();
        } catch (JSONException | RuntimeException e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Vibrator v = vibrator();
        if (v != null) v.cancel();
        call.resolve();
    }
}
