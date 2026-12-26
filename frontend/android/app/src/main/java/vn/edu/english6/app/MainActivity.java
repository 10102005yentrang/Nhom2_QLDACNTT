package vn.edu.english6.app;

import android.content.res.Configuration;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // WebView chỉ đọc cỡ chữ của máy lúc mở app. Đổi cỡ chữ khi app đang mở thì đặt lại, không tải lại trang.
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (getBridge() != null) getBridge().getWebView().getSettings().setTextZoom(Math.round(newConfig.fontScale * 100));
    }
}
