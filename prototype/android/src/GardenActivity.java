package com.julienots.terrier;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Single-origin, offline player. Only the HTML shipped in this APK is trusted. */
public final class GardenActivity extends Activity {
    private static final String GAME = "file:///android_asset/Terrier.html";
    private static final int EXPORT_PNG = 42;
    private WebView garden;
    private byte[] nextImage;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        garden = new WebView(this);
        garden.setBackgroundColor(Color.rgb(18, 52, 40));
        WebSettings settings = garden.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        // Android packaged assets remain accessible when filesystem access is disabled.
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        garden.setWebChromeClient(new WebChromeClient());
        garden.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !GAME.equals(request.getUrl().toString());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (GAME.equals(url.toString()) || "data".equals(url.getScheme()) || "blob".equals(url.getScheme())) return null;
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
        });
        garden.addJavascriptInterface(new Photos(), "TerrierAndroid");
        setContentView(garden);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        garden.loadUrl(GAME);
    }

    private void back() {
        garden.evaluateJavascript("typeof window.terrierBack==='function' && window.terrierBack()",
            handled -> { if (!"true".equals(handled)) finish(); });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        back();
    }

    @SuppressWarnings("deprecation")
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controls = getWindow().getInsetsController();
            if (controls != null) {
                controls.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controls.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override protected void onPause() {
        garden.evaluateJavascript("window.dispatchEvent(new Event('terrier-pause'))", null);
        garden.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        garden.onResume();
    }

    @Override protected void onDestroy() {
        garden.removeJavascriptInterface("TerrierAndroid");
        ((android.view.ViewGroup) garden.getParent()).removeView(garden);
        garden.destroy();
        super.onDestroy();
    }

    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }

    // Only the Android document picker can supply a destination. No storage permission.
    public final class Photos {
        @JavascriptInterface public void savePng(String data) {
            final String prefix = "data:image/png;base64,";
            if (data == null || !data.startsWith(prefix) || data.length() > 16000000) {
                message("Image trop volumineuse.");
                return;
            }
            final byte[] png;
            try {
                png = Base64.decode(data.substring(prefix.length()), Base64.DEFAULT);
            } catch (IllegalArgumentException err) {
                message("Image illisible.");
                return;
            }
            if (png.length < 8 || png[0] != (byte) 137 || png[1] != 80 || png[2] != 78 || png[3] != 71) return;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed() || nextImage != null) return;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("image/png")
                    .putExtra(Intent.EXTRA_TITLE, "Terrier-" + System.currentTimeMillis() + ".png");
                nextImage = png;
                try {
                    startActivityForResult(intent, EXPORT_PNG);
                } catch (android.content.ActivityNotFoundException err) {
                    nextImage = null;
                    message("Aucun gestionnaire de fichiers disponible.");
                }
            });
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        if (requestCode != EXPORT_PNG) return;
        byte[] image = nextImage;
        nextImage = null;
        if (resultCode != RESULT_OK || image == null || result == null || result.getData() == null) return;
        Uri uri = result.getData();
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IOException();
                out.write(image);
            } catch (IOException | SecurityException ex) {
                message("Impossible d’enregistrer la photo.");
                return;
            }
            message("Photo enregistrée.");
        }, "TerrierPhoto").start();
    }
}
