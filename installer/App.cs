using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Reddit JSONL Viewer")]
[assembly: AssemblyDescription("Standalone offline reader and viewer for Reddit JSONL/JSON exports")]
[assembly: AssemblyProduct("Reddit JSONL Viewer")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace RedditJsonlViewer
{
    static class Program
    {
        private static HttpListener _listener;
        private static Thread _serverThread;
        private static int _port;
        private static volatile bool _running = true;

        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { "/", "text/html; charset=utf-8" },
            { "/index.html", "text/html; charset=utf-8" },
            { "/style.css", "text/css; charset=utf-8" },
            { "/app.js", "application/javascript; charset=utf-8" }
        };

        [STAThread]
        static void Main(string[] args)
        {
            if (args != null && args.Length > 0 && string.Equals(args[0], "--uninstall", StringComparison.OrdinalIgnoreCase))
            {
                RunUninstall();
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try
            {
                _port = GetFreePort();
                StartServer(_port);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Failed to start local viewer server:\n" + ex.Message, "Reddit JSONL Viewer", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }

            string url = "http://127.0.0.1:" + _port + "/";
            LaunchViewerWindow(url, true);

            using (var form = CreateControlForm(url))
            {
                Application.Run(form);
            }

            StopServer();
        }

        private static int GetFreePort()
        {
            var tcp = new TcpListener(IPAddress.Loopback, 0);
            tcp.Start();
            int port = ((IPEndPoint)tcp.LocalEndpoint).Port;
            tcp.Stop();
            return port;
        }

        private static void StartServer(int port)
        {
            _listener = new HttpListener();
            _listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
            _listener.Start();

            _serverThread = new Thread(() =>
            {
                var asm = Assembly.GetExecutingAssembly();
                while (_running && _listener != null && _listener.IsListening)
                {
                    try
                    {
                        var ctx = _listener.GetContext();
                        ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx, asm));
                    }
                    catch
                    {
                        if (!_running) break;
                    }
                }
            });
            _serverThread.IsBackground = true;
            _serverThread.Start();
        }

        private static void HandleRequest(HttpListenerContext ctx, Assembly asm)
        {
            try
            {
                string reqPath = ctx.Request.Url.AbsolutePath;
                if (string.IsNullOrEmpty(reqPath) || reqPath == "/")
                {
                    reqPath = "/index.html";
                }

                string resourceName = reqPath.TrimStart('/');
                using (Stream stream = asm.GetManifestResourceStream(resourceName))
                {
                    if (stream == null)
                    {
                        ctx.Response.StatusCode = 404;
                        byte[] notFound = Encoding.UTF8.GetBytes("404 Not Found");
                        ctx.Response.OutputStream.Write(notFound, 0, notFound.Length);
                        ctx.Response.Close();
                        return;
                    }

                    string contentType;
                    if (!MimeTypes.TryGetValue(reqPath, out contentType))
                    {
                        contentType = "application/octet-stream";
                    }

                    ctx.Response.StatusCode = 200;
                    ctx.Response.ContentType = contentType;
                    ctx.Response.Headers["Cache-Control"] = "no-cache";

                    byte[] buffer = new byte[stream.Length];
                    int read = 0;
                    while (read < buffer.Length)
                    {
                        int n = stream.Read(buffer, read, buffer.Length - read);
                        if (n <= 0) break;
                        read += n;
                    }

                    ctx.Response.ContentLength64 = read;
                    ctx.Response.OutputStream.Write(buffer, 0, read);
                    ctx.Response.Close();
                }
            }
            catch
            {
                try { ctx.Response.Abort(); } catch { }
            }
        }

        private static void StopServer()
        {
            _running = false;
            try
            {
                if (_listener != null)
                {
                    _listener.Stop();
                    _listener.Close();
                }
            }
            catch { }
        }

        private static string FindAppBrowserExecutable()
        {
            string[] candidates = { "msedge.exe", "chrome.exe", "brave.exe" };
            foreach (string exe in candidates)
            {
                string path = GetAppPathFromRegistry(exe);
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }

        private static string GetAppPathFromRegistry(string exeName)
        {
            string subKey = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exeName;
            try
            {
                using (var key = Registry.LocalMachine.OpenSubKey(subKey))
                {
                    if (key != null)
                    {
                        object val = key.GetValue(null);
                        if (val != null) return val.ToString().Trim('"');
                    }
                }
                using (var key = Registry.CurrentUser.OpenSubKey(subKey))
                {
                    if (key != null)
                    {
                        object val = key.GetValue(null);
                        if (val != null) return val.ToString().Trim('"');
                    }
                }
            }
            catch { }
            return null;
        }

        private static void LaunchViewerWindow(string url, bool preferAppMode)
        {
            try
            {
                if (preferAppMode)
                {
                    string browserExe = FindAppBrowserExecutable();
                    if (!string.IsNullOrEmpty(browserExe))
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = browserExe,
                            Arguments = "--app=\"" + url + "\"",
                            UseShellExecute = false
                        });
                        return;
                    }
                }
                Process.Start(new ProcessStartInfo
                {
                    FileName = url,
                    UseShellExecute = true
                });
            }
            catch (Exception ex)
            {
                MessageBox.Show("Could not launch browser automatically.\nOpen this URL manually:\n" + url + "\n\n" + ex.Message,
                    "Reddit JSONL Viewer", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private static Form CreateControlForm(string url)
        {
            var form = new Form
            {
                Text = "Reddit JSONL Viewer",
                ClientSize = new Size(410, 185),
                FormBorderStyle = FormBorderStyle.FixedSingle,
                MaximizeBox = false,
                StartPosition = FormStartPosition.CenterScreen,
                BackColor = Color.FromArgb(26, 30, 34),
                ForeColor = Color.FromArgb(240, 243, 246),
                Font = new Font("Segoe UI", 9.5f)
            };

            var titleLabel = new Label
            {
                Text = "Reddit JSONL Reader & Viewer",
                Font = new Font("Segoe UI", 12.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(255, 69, 0),
                Location = new Point(20, 16),
                AutoSize = true
            };

            var statusLabel = new Label
            {
                Text = "Local server active at: " + url + "\nKeep this window open while using the viewer.",
                ForeColor = Color.FromArgb(180, 190, 200),
                Location = new Point(20, 48),
                Size = new Size(370, 40)
            };

            var openAppBtn = new Button
            {
                Text = "Open App Window",
                Location = new Point(20, 102),
                Size = new Size(145, 34),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(255, 69, 0),
                ForeColor = Color.White,
                Cursor = Cursors.Hand
            };
            openAppBtn.FlatAppearance.BorderSize = 0;
            openAppBtn.Click += (s, e) => LaunchViewerWindow(url, true);

            var openBrowserBtn = new Button
            {
                Text = "Open in Browser",
                Location = new Point(175, 102),
                Size = new Size(125, 34),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(43, 50, 58),
                ForeColor = Color.White,
                Cursor = Cursors.Hand
            };
            openBrowserBtn.FlatAppearance.BorderSize = 0;
            openBrowserBtn.Click += (s, e) => LaunchViewerWindow(url, false);

            var exitBtn = new Button
            {
                Text = "Exit",
                Location = new Point(310, 102),
                Size = new Size(80, 34),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(60, 40, 40),
                ForeColor = Color.White,
                Cursor = Cursors.Hand
            };
            exitBtn.FlatAppearance.BorderSize = 0;
            exitBtn.Click += (s, e) => form.Close();

            var footerLabel = new Label
            {
                Text = "100% offline & local. Closing this window stops the local server.",
                ForeColor = Color.FromArgb(120, 130, 140),
                Font = new Font("Segoe UI", 8.2f),
                Location = new Point(20, 150),
                AutoSize = true
            };

            form.Controls.Add(titleLabel);
            form.Controls.Add(statusLabel);
            form.Controls.Add(openAppBtn);
            form.Controls.Add(openBrowserBtn);
            form.Controls.Add(exitBtn);
            form.Controls.Add(footerLabel);

            return form;
        }

        private static void RunUninstall()
        {
            var res = MessageBox.Show(
                "Are you sure you want to uninstall Reddit JSONL Viewer and remove its shortcuts?",
                "Uninstall Reddit JSONL Viewer",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);

            if (res != DialogResult.Yes) return;

            try
            {
                string desktopShortcut = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Reddit JSONL Viewer.lnk");
                if (File.Exists(desktopShortcut)) File.Delete(desktopShortcut);

                string startMenuDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.StartMenu), "Programs", "Reddit JSONL Viewer");
                if (Directory.Exists(startMenuDir)) Directory.Delete(startMenuDir, true);

                Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\RedditJsonlViewer", false);

                string installDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
                if (!string.IsNullOrEmpty(installDir) && Directory.Exists(installDir))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = "cmd.exe",
                        Arguments = "/c timeout /t 2 /nobreak >nul & rmdir /s /q \"" + installDir + "\"",
                        WindowStyle = ProcessWindowStyle.Hidden,
                        CreateNoWindow = true
                    });
                }

                MessageBox.Show("Reddit JSONL Viewer has been uninstalled.", "Uninstall Complete", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Partial uninstall completed with warning:\n" + ex.Message, "Uninstall", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }
    }
}
