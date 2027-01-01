package app.vercel.retromind;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

// The phone's own voice (Marco, 2027-01-01: "Dieser Browser hat keine
// Stimme"). Android's WebView has no Web Speech API, so the app reads aloud
// with Android's text-to-speech: free, without a key. Used by
// lib/nativeVoice.ts; copied into the generated project by
// .github/workflows/android.yml, which also adds the <queries> entry that
// Android 11+ needs to find the speech engine.
@CapacitorPlugin(name = "RetroVoice")
public class VoicePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    private int count = 0;
    /** Waits for the engine to start; only the newest text counts. */
    private PluginCall waiting;
    private final Map<String, PluginCall> speaking = new HashMap<>();

    /** Reads text in lang ("de-DE"); resolves when done or stopped, rejects without a voice. */
    @PluginMethod
    public synchronized void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.resolve();
            return;
        }
        if (waiting != null) waiting.resolve();
        waiting = call;
        if (tts == null) tts = new TextToSpeech(getContext(), this::onInit);
        else if (ready) next();
    }

    @PluginMethod
    public synchronized void stop(PluginCall call) {
        if (waiting != null) waiting.resolve();
        waiting = null;
        if (ready) tts.stop();
        finishAll();
        call.resolve();
    }

    private synchronized void onInit(int status) {
        if (tts == null) return;
        if (status != TextToSpeech.SUCCESS) {
            tts.shutdown();
            tts = null;
            if (waiting != null) waiting.reject("no speech engine", "NO_VOICE");
            waiting = null;
            return;
        }
        tts.setOnUtteranceProgressListener(
            new UtteranceProgressListener() {
                @Override
                public void onStart(String id) {}

                @Override
                public void onDone(String id) {
                    finish(id, true);
                }

                @Override
                public void onStop(String id, boolean interrupted) {
                    finish(id, true);
                }

                @Override
                @SuppressWarnings("deprecation")
                public void onError(String id) {
                    finish(id, false);
                }

                @Override
                public void onError(String id, int code) {
                    finish(id, false);
                }
            }
        );
        ready = true;
        next();
    }

    private void next() {
        PluginCall call = waiting;
        waiting = null;
        if (call == null) return;
        int found = tts.setLanguage(Locale.forLanguageTag(call.getString("lang", "en-US")));
        if (found == TextToSpeech.LANG_MISSING_DATA || found == TextToSpeech.LANG_NOT_SUPPORTED) {
            call.reject("language missing", "NO_VOICE");
            return;
        }
        tts.setSpeechRate(call.getFloat("rate", 1f));
        tts.setPitch(call.getFloat("pitch", 1f));
        finishAll();
        String id = "rm-" + (++count);
        speaking.put(id, call);
        String text = call.getString("text", "");
        int max = TextToSpeech.getMaxSpeechInputLength() - 1;
        if (text.length() > max) text = text.substring(0, max);
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) finish(id, false);
    }

    private synchronized void finish(String id, boolean ok) {
        PluginCall call = speaking.remove(id);
        if (call == null) return;
        if (ok) call.resolve();
        else call.reject("speech failed");
    }

    private void finishAll() {
        List<PluginCall> calls = new ArrayList<>(speaking.values());
        speaking.clear();
        for (PluginCall c : calls) c.resolve();
    }

    @Override
    protected synchronized void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        tts = null;
        ready = false;
    }
}
