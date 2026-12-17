package cl.deltafit.app;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Bundle;

import androidx.core.content.FileProvider;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.lang.reflect.Field;
import java.util.Map;

/** El recorrido completo: enlace real de la web → sticker → foto → Instagram. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = {30, 36})
public class HistoriaTest {
    /** Cada prueba usa otra carpeta, pero FileProvider guarda la primera. */
    @Before
    public void olvidarCarpetas() throws Exception {
        Field f = FileProvider.class.getDeclaredField("sCache");
        f.setAccessible(true);
        ((Map<?, ?>) f.get(null)).clear();
    }

    private static String enlace() throws Exception {
        try (InputStream e = HistoriaTest.class.getResourceAsStream("/enlace.txt"); ByteArrayOutputStream s = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192];
            for (int n; (n = e.read(b)) > 0; ) s.write(b, 0, n);
            return s.toString("UTF-8").trim();
        }
    }

    private static ActivityController<HistoriaActivity> abrir() throws Exception {
        Intent i = Intent.parseUri(enlace(), Intent.URI_INTENT_SCHEME); // igual que Chrome
        assertEquals("deltafit", i.getScheme());
        assertEquals("cl.deltafit.app", i.getPackage());
        return Robolectric.buildActivity(HistoriaActivity.class, i).setup();
    }

    private static File archivo(String n) {
        return new File(RuntimeEnvironment.getApplication().getCacheDir(), "historia/" + n);
    }

    private static void esInstagram(Intent i) {
        assertEquals("com.instagram.share.ADD_TO_STORY", i.getAction());
        assertEquals("com.instagram.android", i.getPackage());
        assertEquals("123456", i.getStringExtra("source_application"));
        assertEquals("content://cl.deltafit.app.archivos/historia/sticker.png", i.getParcelableExtra("interactive_asset_uri").toString());
        assertTrue((i.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0);
    }

    @Test
    public void stickerConservaTransparencia() throws Exception {
        Activity a = abrir().get();
        assertFalse(a.isFinishing());
        Bitmap b = BitmapFactory.decodeFile(archivo("sticker.png").getPath());
        assertEquals(720, b.getWidth());
        assertEquals(0, Color.alpha(b.getPixel(2, 2)));
    }

    @Test
    public void sinFoto() throws Exception {
        Activity a = abrir().get();
        a.findViewById(R.id.sin_foto).performClick();
        Intent i = shadowOf(a).getNextStartedActivity();
        esInstagram(i);
        assertNull(i.getData());
        assertTrue(a.isFinishing());
    }

    @Test
    public void conFotoDeLaCamaraAunqueAndroidRecreeLaPantalla() throws Exception {
        ActivityController<HistoriaActivity> c = abrir();
        c.get().findViewById(R.id.sacar).performClick();
        assertEquals("android.media.action.IMAGE_CAPTURE", shadowOf(c.get()).getNextStartedActivity().getAction());
        try (FileOutputStream f = new FileOutputStream(archivo("camara.jpg"))) {
            Bitmap.createBitmap(3000, 4000, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.JPEG, 80, f);
        }
        Bundle estado = new Bundle();
        c.saveInstanceState(estado);
        HistoriaActivity nueva = Robolectric.buildActivity(HistoriaActivity.class, new Intent()).setup(estado).get();
        nueva.onActivityResult(HistoriaActivity.FOTO, Activity.RESULT_OK, null);
        Intent i = shadowOf(nueva).getNextStartedActivity();
        esInstagram(i);
        assertEquals("content://cl.deltafit.app.archivos/historia/fondo.jpg", i.getData().toString());
        assertEquals("image/jpeg", i.getType());
        Bitmap fondo = BitmapFactory.decodeFile(archivo("fondo.jpg").getPath());
        assertEquals(1440, fondo.getWidth());
        assertEquals(1920, fondo.getHeight());
    }

    @Test
    public void fotoAcostadaQuedaDerecha() throws Exception {
        HistoriaActivity a = abrir().get();
        File f = archivo("camara.jpg");
        Bitmap b = Bitmap.createBitmap(4000, 3000, Bitmap.Config.ARGB_8888);
        b.eraseColor(Color.BLUE);
        new Canvas(b).drawRect(0, 0, 2000, 3000, rojo());
        try (FileOutputStream s = new FileOutputStream(f)) {
            b.compress(Bitmap.CompressFormat.JPEG, 90, s);
        }
        ExifInterface e = new ExifInterface(f.getPath());
        e.setAttribute(ExifInterface.TAG_ORIENTATION, "6"); // girar 90° a la derecha
        e.saveAttributes();
        a.onActivityResult(HistoriaActivity.FOTO, Activity.RESULT_OK, null);
        Bitmap fondo = BitmapFactory.decodeFile(archivo("fondo.jpg").getPath());
        assertEquals(1440, fondo.getWidth());
        assertEquals(1920, fondo.getHeight());
        assertTrue(Color.red(fondo.getPixel(700, 100)) > 200); // la izquierda queda arriba
        assertTrue(Color.blue(fondo.getPixel(700, 1800)) > 200);
    }

    private static Paint rojo() {
        Paint p = new Paint();
        p.setColor(Color.RED);
        return p;
    }

    @Test
    public void cancelarLaCamaraVuelveALasOpciones() throws Exception {
        HistoriaActivity a = abrir().get();
        a.onActivityResult(HistoriaActivity.FOTO, Activity.RESULT_CANCELED, null);
        assertNull(shadowOf(a).getNextStartedActivity());
        assertFalse(a.isFinishing());
    }

    @Test
    public void imagenInvalidaSeCierra() {
        Intent i = new Intent().putExtra("img", "no-es-imagen");
        assertTrue(Robolectric.buildActivity(HistoriaActivity.class, i).create().get().isFinishing());
    }

    @Test
    public void laWebSabeQueEstaEnLaApp() {
        assertEquals("https://www.deltafit.cl/app/activar/?x=1&origen=android#clave",
                InicioActivity.conOrigen(Uri.parse("https://www.deltafit.cl/app/activar/?x=1#clave")).toString());
    }
}
