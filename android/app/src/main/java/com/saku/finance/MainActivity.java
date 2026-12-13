package com.saku.finance;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SakuNfcPlugin.class);
        registerPlugin(SakuWidgetPlugin.class);
        registerPlugin(SakuNotifCapturePlugin.class);
        registerPlugin(SakuFileSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
