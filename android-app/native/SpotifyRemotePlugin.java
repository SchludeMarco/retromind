package app.vercel.retromind;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.spotify.android.appremote.api.ConnectionParams;
import com.spotify.android.appremote.api.Connector;
import com.spotify.android.appremote.api.PlayerApi;
import com.spotify.android.appremote.api.SpotifyAppRemote;
import com.spotify.protocol.client.CallResult;
import com.spotify.protocol.client.Subscription;
import com.spotify.protocol.types.Artist;
import com.spotify.protocol.types.Empty;
import com.spotify.protocol.types.PlayerState;
import com.spotify.protocol.types.Track;

// Spotify in the background (Marco, 2026-12-20: "Jetzt sollte es doch auch
// möglich sein Spotify im Hintergrund zu öffnen, oder?"). Spotify's App
// Remote SDK (native/libs, Apache 2.0, github.com/spotify/android-sdk) talks
// to the Spotify app running as a background service: RetroMind stays in
// front while Spotify plays full songs. Used by lib/spotifyRemote.ts; copied
// into the generated Android project by .github/workflows/android.yml.
//
// Spotify only accepts the connection when the app's package name and the
// SHA-1 of its signing key are entered in the Spotify Developer Dashboard.
@CapacitorPlugin(name = "SpotifyRemote")
public class SpotifyRemotePlugin extends Plugin {

    private SpotifyAppRemote remote;
    private Subscription<PlayerState> playerStates;
    private boolean connecting = false;
    private AudioFocusRequest quiet;

    @PluginMethod
    public void isInstalled(PluginCall call) {
        JSObject result = new JSObject();
        result.put("installed", SpotifyAppRemote.isSpotifyInstalled(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void connect(PluginCall call) {
        if (remote != null && remote.isConnected()) {
            call.resolve();
            return;
        }
        String clientId = call.getString("clientId");
        String redirectUri = call.getString("redirectUri");
        if (clientId == null || redirectUri == null) {
            call.reject("missing clientId or redirectUri");
            return;
        }
        if (!SpotifyAppRemote.isSpotifyInstalled(getContext())) {
            call.reject("not_installed");
            return;
        }
        if (connecting) {
            call.reject("busy");
            return;
        }
        connecting = true;
        ConnectionParams params = new ConnectionParams.Builder(clientId)
            .setRedirectUri(redirectUri)
            .showAuthView(Boolean.TRUE.equals(call.getBoolean("showAuthView", true)))
            .build();
        final boolean[] answered = { false };
        getActivity().runOnUiThread(() -> SpotifyAppRemote.connect(getActivity(), params, new Connector.ConnectionListener() {
            @Override
            public void onConnected(SpotifyAppRemote appRemote) {
                connecting = false;
                remote = appRemote;
                subscribe();
                if (!answered[0]) {
                    answered[0] = true;
                    call.resolve();
                }
            }

            @Override
            public void onFailure(Throwable error) {
                connecting = false;
                // Also called later when an open connection breaks.
                dropRemote();
                JSObject event = new JSObject();
                event.put("reason", describe(error));
                notifyListeners("disconnected", event);
                if (!answered[0]) {
                    answered[0] = true;
                    call.reject(describe(error));
                }
            }
        }));
    }

    @PluginMethod
    public void play(PluginCall call) {
        String uri = call.getString("uri");
        if (uri == null) {
            call.reject("missing uri");
            return;
        }
        PlayerApi player = player(call);
        if (player != null) answer(call, player.play(uri));
    }

    @PluginMethod
    public void pause(PluginCall call) {
        PlayerApi player = player(call);
        if (player != null) answer(call, player.pause());
    }

    @PluginMethod
    public void resume(PluginCall call) {
        PlayerApi player = player(call);
        if (player != null) answer(call, player.resume());
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        Long position = call.getLong("positionMs");
        PlayerApi player = player(call);
        if (player != null) answer(call, player.seekTo(position == null ? 0 : position));
    }

    @PluginMethod
    public void skipNext(PluginCall call) {
        PlayerApi player = player(call);
        if (player != null) answer(call, player.skipNext());
    }

    @PluginMethod
    public void skipPrevious(PluginCall call) {
        PlayerApi player = player(call);
        if (player != null) answer(call, player.skipPrevious());
    }

    // Spotify's volume can't be set from outside. But when another app has
    // something short to say, Android itself glides everyone else down (and
    // back up after unduck). RetroMind asks for that before it pauses, so the
    // music doesn't break off (Marco, 2026-12-28: "sollte die normale Musik
    // langsam ausgehen"). RetroMind's own sound is not touched by it.
    @PluginMethod
    public void duck(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.reject("too_old");
            return;
        }
        letGo();
        AudioFocusRequest request = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build())
            .setOnAudioFocusChangeListener(change -> { })
            .build();
        if (audio().requestAudioFocus(request) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            call.reject("no_focus");
            return;
        }
        quiet = request;
        call.resolve();
    }

    @PluginMethod
    public void unduck(PluginCall call) {
        letGo();
        call.resolve();
    }

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    private void letGo() {
        if (quiet != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) audio().abandonAudioFocusRequest(quiet);
        quiet = null;
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        if (remote != null) SpotifyAppRemote.disconnect(remote);
        dropRemote();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        letGo();
        if (remote != null) SpotifyAppRemote.disconnect(remote);
        dropRemote();
        super.handleOnDestroy();
    }

    private PlayerApi player(PluginCall call) {
        if (remote == null || !remote.isConnected()) {
            call.reject("not_connected");
            return null;
        }
        return remote.getPlayerApi();
    }

    private void answer(PluginCall call, CallResult<Empty> result) {
        result
            .setResultCallback(empty -> call.resolve())
            .setErrorCallback(error -> call.reject(describe(error)));
    }

    private void subscribe() {
        if (playerStates != null) playerStates.cancel();
        playerStates = remote.getPlayerApi().subscribeToPlayerState();
        playerStates.setEventCallback(state -> notifyListeners("playerState", toJs(state)));
    }

    private void dropRemote() {
        if (playerStates != null) playerStates.cancel();
        playerStates = null;
        remote = null;
    }

    private static String describe(Throwable error) {
        String message = error.getMessage();
        return error.getClass().getSimpleName() + (message == null ? "" : ": " + message);
    }

    private static JSObject toJs(PlayerState state) {
        JSObject result = new JSObject();
        result.put("isPaused", state.isPaused);
        result.put("position", state.playbackPosition);
        Track track = state.track;
        if (track != null) {
            JSObject t = new JSObject();
            t.put("name", track.name);
            t.put("uri", track.uri);
            t.put("duration", track.duration);
            StringBuilder artists = new StringBuilder();
            if (track.artists != null) {
                for (Artist a : track.artists) {
                    if (a == null || a.name == null) continue;
                    if (artists.length() > 0) artists.append(", ");
                    artists.append(a.name);
                }
            } else if (track.artist != null && track.artist.name != null) {
                artists.append(track.artist.name);
            }
            t.put("artists", artists.toString());
            // "spotify:image:<id>", shown in the page as https://i.scdn.co/image/<id>.
            t.put("image", track.imageUri == null ? null : track.imageUri.raw);
            result.put("track", t);
        }
        return result;
    }
}
