package cl.deltafit.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.ImageView;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Recibe el sticker de la app web y lo entrega directo a las historias de Instagram, sobre una foto.
 * Formato oficial: https://developers.facebook.com/docs/instagram-platform/sharing-to-stories
 */
public class HistoriaActivity extends Activity {
    static final String INSTAGRAM = "com.instagram.android";
    static final String ARCHIVOS = "cl.deltafit.app.archivos";
    static final int FOTO = 1, GALERIA = 2;
    private static final int LADO_MAXIMO = 1920;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        // Al volver de la cámara Android puede recrear la pantalla: el sticker ya está en el archivo.
        if (guardado == null && !recibir(getIntent().getStringExtra("img"))) {
            avisar(R.string.error);
            finish();
            return;
        }
        setContentView(R.layout.historia);
        ((ImageView) findViewById(R.id.sticker)).setImageBitmap(BitmapFactory.decodeFile(archivo("sticker.png").getPath()));
        findViewById(R.id.fondo).setOnClickListener(v -> finish());
        findViewById(R.id.sacar).setOnClickListener(v -> sacarFoto());
        findViewById(R.id.elegir).setOnClickListener(v -> elegirFoto());
        findViewById(R.id.sin_foto).setOnClickListener(v -> compartir(null));
    }

    private File archivo(String nombre) {
        File carpeta = new File(getCacheDir(), "historia");
        carpeta.mkdirs();
        return new File(carpeta, nombre);
    }

    private Uri uri(File f) {
        return FileProvider.getUriForFile(this, ARCHIVOS, f);
    }

    /** El sticker llega como WebP en base64. Instagram pide PNG o JPG: se guarda como PNG para conservar la transparencia. */
    private boolean recibir(String base64) {
        if (base64 == null) return false;
        try {
            byte[] datos = Base64.decode(base64, Base64.URL_SAFE);
            Bitmap b = BitmapFactory.decodeByteArray(datos, 0, datos.length);
            return b != null && guardar(b, "sticker.png", Bitmap.CompressFormat.PNG);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private boolean guardar(Bitmap b, String nombre, Bitmap.CompressFormat formato) {
        try (FileOutputStream salida = new FileOutputStream(archivo(nombre))) {
            return b.compress(formato, 92, salida);
        } catch (IOException e) {
            return false;
        }
    }

    private void sacarFoto() {
        Uri destino = uri(archivo("camara.jpg"));
        Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, destino)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", destino));
        abrir(i, FOTO, R.string.sin_camara);
    }

    private void elegirFoto() {
        abrir(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), GALERIA, R.string.error);
    }

    private void abrir(Intent i, int codigo, int siFalla) {
        try {
            startActivityForResult(i, codigo);
        } catch (ActivityNotFoundException | SecurityException e) {
            avisar(siFalla);
        }
    }

    @Override
    protected void onActivityResult(int codigo, int resultado, Intent datos) {
        super.onActivityResult(codigo, resultado, datos);
        if (resultado != RESULT_OK) return; // canceló: sigue en las opciones
        Uri foto = codigo == FOTO ? uri(archivo("camara.jpg")) : datos == null ? null : datos.getData();
        if (foto == null || !prepararFondo(foto)) {
            avisar(R.string.error);
            return;
        }
        compartir(uri(archivo("fondo.jpg")));
    }

    /** Copia la foto derecha (según su orientación) y en un tamaño que Instagram acepta bien. */
    private boolean prepararFondo(Uri foto) {
        try {
            Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), foto), (d, info, fuente) -> {
                int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                float escala = Math.min(1f, (float) LADO_MAXIMO / Math.max(w, h));
                d.setTargetSize(Math.max(1, Math.round(w * escala)), Math.max(1, Math.round(h * escala)));
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            });
            return guardar(b, "fondo.jpg", Bitmap.CompressFormat.JPEG);
        } catch (IOException | SecurityException e) {
            return false;
        }
    }

    private void compartir(Uri fondo) {
        Uri sticker = uri(archivo("sticker.png"));
        String appId = getString(R.string.facebook_app_id);
        if (!appId.isEmpty()) {
            Intent i = new Intent("com.instagram.share.ADD_TO_STORY").setPackage(INSTAGRAM)
                    .putExtra("source_application", appId)
                    .putExtra("interactive_asset_uri", sticker)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (fondo != null) {
                i.setDataAndType(fondo, "image/jpeg");
            } else {
                i.setType("image/png").putExtra("top_background_color", "#111111").putExtra("bottom_background_color", "#252525");
            }
            grantUriPermission(INSTAGRAM, sticker, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try {
                startActivity(i);
                finish();
                return;
            } catch (ActivityNotFoundException e) {
                avisar(R.string.sin_instagram);
            }
        }
        // Sin Instagram, o sin el identificador de Meta: menú normal para compartir el sticker.
        Intent enviar = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, sticker).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        enviar.setClipData(ClipData.newRawUri("", sticker));
        startActivity(Intent.createChooser(enviar, null));
        finish();
    }

    private void avisar(int texto) {
        Toast.makeText(this, texto, Toast.LENGTH_LONG).show();
    }
}
