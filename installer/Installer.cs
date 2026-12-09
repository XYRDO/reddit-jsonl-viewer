using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Reddit JSONL Viewer Setup")]
[assembly: AssemblyDescription("Standalone Installer for Reddit JSONL Reader & Viewer")]
[assembly: AssemblyProduct("Reddit JSONL Viewer Installer")]
[assembly: AssemblyVersion("1.1.0.0")]
[assembly: AssemblyFileVersion("1.1.0.0")]

namespace RedditJsonlViewerInstaller
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            string defaultDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "RedditJsonlViewer"
            );

            if (args != null && args.Length > 0 && string.Equals(args[0], "/S", StringComparison.OrdinalIgnoreCase))
            {
                string targetDir = args.Length > 1 ? args[1] : defaultDir;
                PerformInstall(targetDir, true, true, false, null);
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm(defaultDir));
        }

        public static void PerformInstall(string installDir, bool createDesktop, bool createStartMenu, bool launchAfter, ProgressBar progressBar)
        {
            Directory.CreateDirectory(installDir);
            if (progressBar != null) progressBar.Value = 25;

            var asm = Assembly.GetExecutingAssembly();
            string exeOutPath = Path.Combine(installDir, "RedditJsonlViewer.exe");
            ExtractResource(asm, "RedditJsonlViewer.exe", exeOutPath);
            if (progressBar != null) progressBar.Value = 55;

            string readmeOutPath = Path.Combine(installDir, "README.md");
            ExtractResource(asm, "README.md", readmeOutPath);
            if (progressBar != null) progressBar.Value = 70;

            if (createDesktop)
            {
                string desktopLnk = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                    "Reddit JSONL Viewer.lnk"
                );
                CreateShortcut(desktopLnk, exeOutPath, installDir, "Standalone Reddit JSONL Reader & Viewer");
            }

            if (createStartMenu)
            {
                string startMenuDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.StartMenu),
                    "Programs",
                    "Reddit JSONL Viewer"
                );
                Directory.CreateDirectory(startMenuDir);
                CreateShortcut(Path.Combine(startMenuDir, "Reddit JSONL Viewer.lnk"), exeOutPath, installDir, "Standalone Reddit JSONL Reader & Viewer");
                CreateShortcut(Path.Combine(startMenuDir, "Uninstall Reddit JSONL Viewer.lnk"), exeOutPath, installDir, "Uninstall Reddit JSONL Viewer", "--uninstall");
            }
            if (progressBar != null) progressBar.Value = 85;

            RegisterUninstaller(installDir, exeOutPath);
            if (progressBar != null) progressBar.Value = 100;

            if (launchAfter && File.Exists(exeOutPath))
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = exeOutPath,
                    WorkingDirectory = installDir,
                    UseShellExecute = true
                });
            }
        }

        private static void ExtractResource(Assembly asm, string resourceName, string destinationPath)
        {
            using (Stream input = asm.GetManifestResourceStream(resourceName))
            {
                if (input == null)
                {
                    throw new InvalidOperationException("Missing embedded installer payload: " + resourceName);
                }
                using (FileStream output = new FileStream(destinationPath, FileMode.Create, FileAccess.Write))
                {
                    input.CopyTo(output);
                }
            }
        }

        private static void CreateShortcut(string shortcutPath, string targetPath, string workingDir, string description, string arguments = "")
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) return;
            object shell = Activator.CreateInstance(shellType);
            try
            {
                object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { shortcutPath });
                Type scType = shortcut.GetType();
                scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
                scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workingDir });
                scType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { description });
                if (!string.IsNullOrEmpty(arguments))
                {
                    scType.InvokeMember("Arguments", BindingFlags.SetProperty, null, shortcut, new object[] { arguments });
                }
                scType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath + ",0" });
                scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
            }
            finally
            {
                try { System.Runtime.InteropServices.Marshal.ReleaseComObject(shell); } catch { }
            }
        }

        private static void RegisterUninstaller(string installDir, string exePath)
        {
            const string regPath = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\RedditJsonlViewer";
            using (var key = Registry.CurrentUser.CreateSubKey(regPath))
            {
                if (key == null) return;
                key.SetValue("DisplayName", "Reddit JSONL Viewer");
                key.SetValue("DisplayVersion", "1.1.0");
                key.SetValue("InstallLocation", installDir);
                key.SetValue("DisplayIcon", exePath);
                key.SetValue("UninstallString", "\"" + exePath + "\" --uninstall");
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }
    }

    public class SetupForm : Form
    {
        private TextBox _pathBox;
        private CheckBox _acceptCheck;
        private CheckBox _desktopCheck;
        private CheckBox _startMenuCheck;
        private CheckBox _launchCheck;
        private ProgressBar _progressBar;
        private Button _installBtn;
        private Button _cancelBtn;

        public SetupForm(string defaultDir)
        {
            Text = "Reddit JSONL Viewer — Setup Wizard";
            ClientSize = new Size(560, 460);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(22, 26, 30);
            ForeColor = Color.FromArgb(240, 243, 246);
            Font = new Font("Segoe UI", 9.5f);

            var headerPanel = new Panel
            {
                Dock = DockStyle.Top,
                Height = 68,
                BackColor = Color.FromArgb(30, 35, 41)
            };

            var titleLbl = new Label
            {
                Text = "Install Reddit JSONL Reader & Viewer",
                Font = new Font("Segoe UI", 13.5f, FontStyle.Bold),
                ForeColor = Color.FromArgb(255, 69, 0),
                Location = new Point(20, 12),
                AutoSize = true
            };

            var subLbl = new Label
            {
                Text = "Standalone offline desktop viewer for Reddit JSONL & JSON exports",
                ForeColor = Color.FromArgb(165, 175, 185),
                Location = new Point(22, 40),
                AutoSize = true
            };

            headerPanel.Controls.Add(titleLbl);
            headerPanel.Controls.Add(subLbl);

            var disclaimerLbl = new Label
            {
                Text = "Intended Use & Legal Disclaimer (Please Read):",
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                Location = new Point(20, 82),
                AutoSize = true
            };

            var disclaimerBox = new TextBox
            {
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(16, 19, 22),
                ForeColor = Color.FromArgb(210, 218, 226),
                BorderStyle = BorderStyle.FixedSingle,
                Location = new Point(20, 106),
                Size = new Size(520, 130),
                Text =
                    "CREDITS & ATTRIBUTION:\r\n" +
                    "The Arctic Studio module and archive schema support (_meta, 2023-04+ / 2023-11+ / 2026-10) are built around the open-source Project Arctic Shift API and documentation created by ArthurHeitmann (github.com/ArthurHeitmann/arctic_shift | arctic-shift.photon-reddit.com). Not officially affiliated with ArthurHeitmann or Reddit Inc.\r\n\r\n" +
                    "INTENDED USE & API ETIQUETTE:\r\n" +
                    "Intended solely as a local utility for reading, organizing, archiving, and researching user-owned Reddit data exports or lawfully accessible public archives. Do not flood or automate bulk scraping against the free rate-limited Arctic Shift API.\r\n\r\n" +
                    "LEGAL COMPLIANCE & PROHIBITED CONDUCT:\r\n" +
                    "This tool must NOT be used for any unlawful purpose or criminal offence, including unauthorized scraping, circumvention of access controls, harassment, stalking, cyberbullying, intimidation, doxxing, defamation, identity theft, fraud, or violation of privacy/data-protection laws.\r\n\r\n" +
                    "NO WARRANTY:\r\n" +
                    "Provided \"AS IS\" without warranty of any kind. All local file parsing runs entirely on your device."
            };

            _acceptCheck = new CheckBox
            {
                Text = "I have read and accept the Intended Use & Legal Disclaimer",
                Location = new Point(20, 244),
                AutoSize = true,
                Checked = false
            };
            _acceptCheck.CheckedChanged += (s, e) => { _installBtn.Enabled = _acceptCheck.Checked; };

            var pathLbl = new Label
            {
                Text = "Installation Folder:",
                Location = new Point(20, 276),
                AutoSize = true
            };

            _pathBox = new TextBox
            {
                Text = defaultDir,
                Location = new Point(20, 298),
                Size = new Size(430, 25),
                BackColor = Color.FromArgb(30, 35, 41),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle
            };

            var browseBtn = new Button
            {
                Text = "Browse...",
                Location = new Point(458, 297),
                Size = new Size(82, 26),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(46, 54, 64),
                ForeColor = Color.White
            };
            browseBtn.FlatAppearance.BorderSize = 0;
            browseBtn.Click += (s, e) =>
            {
                using (var dlg = new FolderBrowserDialog())
                {
                    dlg.SelectedPath = _pathBox.Text;
                    if (dlg.ShowDialog() == DialogResult.OK)
                    {
                        _pathBox.Text = Path.Combine(dlg.SelectedPath, "RedditJsonlViewer");
                    }
                }
            };

            _desktopCheck = new CheckBox
            {
                Text = "Create Desktop shortcut",
                Location = new Point(20, 334),
                AutoSize = true,
                Checked = true
            };

            _startMenuCheck = new CheckBox
            {
                Text = "Create Start Menu shortcut",
                Location = new Point(210, 334),
                AutoSize = true,
                Checked = true
            };

            _launchCheck = new CheckBox
            {
                Text = "Launch Reddit JSONL Viewer after install",
                Location = new Point(20, 360),
                AutoSize = true,
                Checked = true
            };

            _progressBar = new ProgressBar
            {
                Location = new Point(20, 392),
                Size = new Size(520, 14),
                Minimum = 0,
                Maximum = 100
            };

            _installBtn = new Button
            {
                Text = "Install",
                Location = new Point(348, 416),
                Size = new Size(92, 32),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(255, 69, 0),
                ForeColor = Color.White,
                Enabled = false,
                Cursor = Cursors.Hand
            };
            _installBtn.FlatAppearance.BorderSize = 0;
            _installBtn.Click += OnInstallClick;

            _cancelBtn = new Button
            {
                Text = "Cancel",
                Location = new Point(448, 416),
                Size = new Size(92, 32),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(46, 54, 64),
                ForeColor = Color.White,
                Cursor = Cursors.Hand
            };
            _cancelBtn.FlatAppearance.BorderSize = 0;
            _cancelBtn.Click += (s, e) => Close();

            Controls.Add(headerPanel);
            Controls.Add(disclaimerLbl);
            Controls.Add(disclaimerBox);
            Controls.Add(_acceptCheck);
            Controls.Add(pathLbl);
            Controls.Add(_pathBox);
            Controls.Add(browseBtn);
            Controls.Add(_desktopCheck);
            Controls.Add(_startMenuCheck);
            Controls.Add(_launchCheck);
            Controls.Add(_progressBar);
            Controls.Add(_installBtn);
            Controls.Add(_cancelBtn);
        }

        private void OnInstallClick(object sender, EventArgs e)
        {
            string targetDir = _pathBox.Text.Trim();
            if (string.IsNullOrEmpty(targetDir))
            {
                MessageBox.Show("Please specify an installation folder.", "Setup", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            _installBtn.Enabled = false;
            _cancelBtn.Enabled = false;

            try
            {
                Program.PerformInstall(targetDir, _desktopCheck.Checked, _startMenuCheck.Checked, _launchCheck.Checked, _progressBar);
                MessageBox.Show(
                    "Reddit JSONL Viewer was installed successfully to:\n" + targetDir,
                    "Installation Complete",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
                Close();
            }
            catch (Exception ex)
            {
                _installBtn.Enabled = true;
                _cancelBtn.Enabled = true;
                MessageBox.Show("Installation failed:\n" + ex.Message, "Setup Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}
