package cl.deltafit.app;

import android.net.Uri;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Abre www.deltafit.cl/app/ a pantalla completa y le avisa a la web que está dentro de la app. */
public class InicioActivity extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        return conOrigen(super.getLaunchingUrl());
    }

    static Uri conOrigen(Uri u) {
        return u.getQueryParameter("origen") != null ? u : u.buildUpon().appendQueryParameter("origen", "android").build();
    }
}
