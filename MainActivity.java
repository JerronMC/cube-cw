package com.ronnstudio.cubecw;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.IOException;

public class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/";
    private WebView web;
    private TextToSpeech tts;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tts = new TextToSpeech(this, s -> {});
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void speak(String t) { tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "cw"); }
        }, "CW");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (!url.startsWith(HOME)) return null;
                String name = url.substring(HOME.length());
                try {
                    String type = name.endsWith(".js") ? "text/javascript" : "text/html";
                    return new WebResourceResponse(type, "UTF-8", getAssets().open(name));
                } catch (IOException e) { return null; }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                if (r.getOrigin().toString().startsWith("https://appassets.androidplatform.net"))
                    r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                else r.deny();
            }
        });
        setContentView(web);
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) load();
        else requestPermissions(new String[]{Manifest.permission.CAMERA}, 1);
    }

    private void load() { web.loadUrl(HOME + "index.html"); }

    @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { load(); }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }

    @Override protected void onDestroy() { tts.shutdown(); web.destroy(); super.onDestroy(); }
}
