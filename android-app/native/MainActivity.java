package app.vercel.retromind;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Replaces Capacitor's generated MainActivity (.github/workflows/android.yml)
// to register RetroMind's own plugin, which lives in the app itself.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SpotifyRemotePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
