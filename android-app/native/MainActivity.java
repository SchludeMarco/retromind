package app.vercel.retromind;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Replaces Capacitor's generated MainActivity (.github/workflows/android.yml)
// to register RetroMind's own plugins, which live in the app itself.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SpotifyRemotePlugin.class);
        registerPlugin(HapticsPlugin.class);
        registerPlugin(VoicePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
