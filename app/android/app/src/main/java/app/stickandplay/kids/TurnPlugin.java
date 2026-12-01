package app.stickandplay.kids;

import android.content.pm.ActivityInfo;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Where something is typed the device may be held upright (web/js/platform.js, Specs/features/startup.md 3.7): the page
// asks with Turn.set({ to }): "portrait" turns a phone, "any" lets a tablet turn as it is held, anything else is the
// manifest's sideways orientation. The activity is not restarted (android:configChanges has "orientation" and
// "screenSize"), so the page only gets a new size.
@CapacitorPlugin(name = "Turn")
public class TurnPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        final String to = call.getString("to", "landscape");
        getActivity().runOnUiThread(() -> {
            int orientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
            if ("portrait".equals(to)) orientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
            else if ("any".equals(to)) orientation = ActivityInfo.SCREEN_ORIENTATION_FULL_USER;
            getActivity().setRequestedOrientation(orientation);
            call.resolve();
        });
    }
}
