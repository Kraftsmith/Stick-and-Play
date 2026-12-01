package app.stickandplay.kids;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// The parent zone on a phone is upright (web/js/platform.js turn, Specs/features/startup.md 3.7): the page asks for it
// with Turn.set({ upright: true }) and gives the manifest's sideways orientation back with false. The activity is not
// restarted (android:configChanges has "orientation" and "screenSize"), so the page only gets a new size.
@CapacitorPlugin(name = "Turn")
public class TurnPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        final boolean upright = Boolean.TRUE.equals(call.getBoolean("upright", false));
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(
                upright ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            );
            call.resolve();
        });
    }
}
