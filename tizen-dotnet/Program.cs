using System;
using System.IO;
using System.Threading.Tasks;
using Tizen;
using Tizen.NUI;
using Tizen.NUI.BaseComponents;

namespace HomeAssistantTizen
{
    public class App : NUIApplication
    {
        private const string LogTag = "HomeAssistantTizen";
        private WebView _webView;
        private string _bridgeScript = string.Empty;
        private string _discoveredUrl;
        private Timer _discoveryTimer;

        protected override void OnCreate()
        {
            base.OnCreate();

            string resDir = DirectoryInfo.Resource;
            string bridgePath = System.IO.Path.Combine(resDir, "web", "ha-tizen-bridge.js");
            if (File.Exists(bridgePath))
            {
                _bridgeScript = File.ReadAllText(bridgePath);
            }

            Window window = Window.Instance;
            window.BackgroundColor = new Color(0.043f, 0.067f, 0.125f, 1.0f);
            window.KeyEvent += OnWindowKeyEvent;

            _webView = new WebView
            {
                WidthResizePolicy = ResizePolicyType.FillToParent,
                HeightResizePolicy = ResizePolicyType.FillToParent,
                Focusable = true,
            };

            _webView.PageLoadFinished += OnPageLoadFinished;
            window.Add(_webView);
            FocusManager.Instance.SetCurrentFocusView(_webView);

            string setupUrl = "file://" + System.IO.Path.Combine(resDir, "web", "index.html");
            _webView.LoadUrl(setupUrl);

            StartBackgroundLanDiscovery();
        }

        private void StartBackgroundLanDiscovery()
        {
            Task.Run(async () =>
            {
                string found = await LanDiscovery.DiscoverHomeAssistantAsync().ConfigureAwait(false);
                if (!string.IsNullOrEmpty(found))
                {
                    _discoveredUrl = found;
                    Log.Info(LogTag, $"Discovered Home Assistant at {found}");
                }
            });

            // Poll on the NUI main thread until discovery completes (up to ~10s)
            int ticks = 0;
            _discoveryTimer = new Timer(400);
            _discoveryTimer.Tick += (s, e) =>
            {
                ticks++;
                if (!string.IsNullOrEmpty(_discoveredUrl))
                {
                    InjectDiscoveredUrl(_discoveredUrl);
                    return false;
                }
                return ticks < 25;
            };
            _discoveryTimer.Start();
        }

        private void InjectDiscoveredUrl(string url)
        {
            if (_webView == null || string.IsNullOrEmpty(url)) return;
            string escaped = url.Replace("\\", "\\\\").Replace("'", "\\'");
            string js = $"window.__HA_TIZEN_DISCOVERED_URL__='{escaped}';" +
                        $"window.dispatchEvent(new CustomEvent('ha-tizen-discovered',{{detail:'{escaped}'}}));";
            try
            {
                _webView.EvaluateJavaScript(js);
            }
            catch (Exception ex)
            {
                Log.Warn(LogTag, $"Failed to inject discovered URL: {ex.Message}");
            }
        }

        private void OnPageLoadFinished(object sender, WebViewPageLoadEventArgs e)
        {
            string url = e?.PageUrl ?? _webView?.Url ?? string.Empty;
            Log.Info(LogTag, $"PageLoadFinished: {url}");

            if (url.StartsWith("file://", StringComparison.OrdinalIgnoreCase))
            {
                if (!string.IsNullOrEmpty(_discoveredUrl))
                {
                    InjectDiscoveredUrl(_discoveredUrl);
                }
                return;
            }

            if ((url.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                 url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)) &&
                !string.IsNullOrEmpty(_bridgeScript))
            {
                try
                {
                    // Inject our D-pad + virtual cursor + login navigation bridge directly into Home Assistant
                    string payload = "window.__HA_TIZEN_NATIVE_HOST__=true;\n" + _bridgeScript;
                    _webView.EvaluateJavaScript(payload);
                }
                catch (Exception ex)
                {
                    Log.Error(LogTag, $"Failed to inject bridge script: {ex.Message}");
                }
            }
        }

        private void OnWindowKeyEvent(object sender, Window.KeyEventArgs e)
        {
            if (e.Key.State != Key.StateType.Down) return;

            // Let WebView handle navigation keys; exit app only if Back is pressed on the root Setup page
            if (e.Key.KeyPressedName == "XF86Back" || e.Key.KeyPressedName == "Escape")
            {
                if (_webView != null && _webView.CanGoBack())
                {
                    _webView.GoBack();
                }
            }
        }

        public static void Main(string[] args)
        {
            var app = new App();
            app.Run(args);
        }
    }
}
