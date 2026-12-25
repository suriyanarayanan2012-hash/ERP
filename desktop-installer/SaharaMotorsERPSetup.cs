using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Sahara Motors ERP Setup")]
[assembly: AssemblyDescription("Windows Desktop Installer for Sahara Motors ERP — Developed by Dhanam Technologies")]
[assembly: AssemblyCompany("Dhanam Technologies")]
[assembly: AssemblyProduct("Sahara Motors ERP Installer")]
[assembly: AssemblyCopyright("© 2026 Dhanam Technologies • https://dhanam-technologies.com/")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace SaharaMotorsSetup
{
    static class Program
    {
        public const string AppName = "Sahara Motors ERP";
        public const string Publisher = "Dhanam Technologies (for Sahara Motors W.L.L.)";
        public const string DeveloperName = "Dhanam Technologies";
        public const string DeveloperUrl = "https://dhanam-technologies.com/";
        public const string PortalUrl = "https://erp.saharamotorsbh.com/login.html";
        public const string AppVersion = "1.0.0";
        public const string UninstallRegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\SaharaMotorsERP";

        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.ThreadException += (s, e) =>
            {
                MessageBox.Show("Setup encountered an error:\n" + e.Exception.Message, AppName + " Setup", MessageBoxButtons.OK, MessageBoxIcon.Error);
            };

            bool uninstallMode = false;
            bool silentMode = false;

            if (args != null)
            {
                foreach (string a in args)
                {
                    string arg = (a ?? "").Trim().ToLowerInvariant();
                    if (arg == "--uninstall" || arg == "/uninstall") uninstallMode = true;
                    if (arg == "--silent" || arg == "/s" || arg == "/silent") silentMode = true;
                }
            }

            if (uninstallMode)
            {
                RunUninstall(silentMode);
                return;
            }

            if (silentMode)
            {
                try
                {
                    InstallerEngine.Install(InstallerEngine.GetDefaultInstallDir(), true, true, false, null);
                }
                catch (Exception ex)
                {
                    MessageBox.Show("Installation failed:\n" + ex.Message, AppName + " Setup", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    Environment.ExitCode = 1;
                }
                return;
            }

            Application.Run(new SetupForm());
        }

        private static void RunUninstall(bool silent)
        {
            if (!silent)
            {
                DialogResult res = MessageBox.Show(
                    "Remove Sahara Motors ERP desktop shortcut and launcher from this computer?\n\nYour live portal data on https://erp.saharamotorsbh.com/ is untouched.",
                    "Uninstall " + AppName,
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question
                );
                if (res != DialogResult.Yes) return;
            }

            try
            {
                InstallerEngine.Uninstall();
                if (!silent)
                {
                    MessageBox.Show(
                        AppName + " has been uninstalled.",
                        "Uninstall Complete",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                }
            }
            catch (Exception ex)
            {
                if (!silent)
                {
                    MessageBox.Show("Uninstall error:\n" + ex.Message, "Uninstall " + AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            }
        }
    }

    static class InstallerEngine
    {
        public static string GetDefaultInstallDir()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(Program.UninstallRegKey))
                {
                    if (key != null)
                    {
                        string prev = key.GetValue("InstallLocation") as string;
                        if (!string.IsNullOrWhiteSpace(prev)) return prev.Trim();
                    }
                }
            }
            catch { }

            return Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SaharaMotorsERP"
            );
        }

        public static void Install(string customInstallDir, bool createDesktopShortcut, bool createStartMenuShortcut, bool launchAfter, Action<int, string> onProgress)
        {
            string installDir = string.IsNullOrWhiteSpace(customInstallDir) ? GetDefaultInstallDir() : customInstallDir.Trim();
            Directory.CreateDirectory(installDir);

            string exeTarget = Path.Combine(installDir, "SaharaMotorsERP.exe");
            // Use a new icon path so Explorer does not keep a cached icon from
            // an earlier install that used the same filename.
            string icoTarget = Path.Combine(installDir, "sahara-motors-erp-20261224-compact.ico");
            string uninstTarget = Path.Combine(installDir, "Uninstall.exe");

            if (onProgress != null) onProgress(25, "Extracting Sahara Motors ERP launcher...");
            ExtractResource("SaharaMotorsERP.exe", exeTarget);
            ExtractResource("sahara-erp.ico", icoTarget);
            string legacyIcoTarget = Path.Combine(installDir, "sahara-erp.ico");
            if (File.Exists(legacyIcoTarget)) File.Delete(legacyIcoTarget);
            string priorBrandedIcoTarget = Path.Combine(installDir, "sahara-motors-erp-20261224.ico");
            if (File.Exists(priorBrandedIcoTarget)) File.Delete(priorBrandedIcoTarget);

            string selfExe = Assembly.GetExecutingAssembly().Location;
            if (!string.Equals(Path.GetFullPath(selfExe), Path.GetFullPath(uninstTarget), StringComparison.OrdinalIgnoreCase))
            {
                File.Copy(selfExe, uninstTarget, true);
            }

            if (onProgress != null) onProgress(60, "Creating Windows shortcuts...");
            if (createDesktopShortcut)
            {
                string desktopPath = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                CreateShortcut(
                    Path.Combine(desktopPath, Program.AppName + ".lnk"),
                    exeTarget,
                    installDir,
                    icoTarget,
                    "Open Sahara Motors ERP Portal"
                );
            }

            if (createStartMenuShortcut)
            {
                string programsDir = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                string appMenuDir = Path.Combine(programsDir, Program.AppName);
                Directory.CreateDirectory(appMenuDir);
                CreateShortcut(
                    Path.Combine(appMenuDir, Program.AppName + ".lnk"),
                    exeTarget,
                    installDir,
                    icoTarget,
                    "Open Sahara Motors ERP Portal"
                );
                CreateShortcut(
                    Path.Combine(appMenuDir, "Uninstall " + Program.AppName + ".lnk"),
                    uninstTarget,
                    installDir,
                    icoTarget,
                    "Uninstall " + Program.AppName,
                    "--uninstall"
                );
            }

            if (onProgress != null) onProgress(85, "Registering application in Windows...");
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(Program.UninstallRegKey))
            {
                key.SetValue("DisplayName", Program.AppName);
                key.SetValue("DisplayVersion", Program.AppVersion);
                key.SetValue("Publisher", Program.Publisher);
                key.SetValue("DisplayIcon", icoTarget + ",0");
                key.SetValue("InstallLocation", installDir);
                key.SetValue("UninstallString", "\"" + uninstTarget + "\" --uninstall");
                key.SetValue("URLInfoAbout", Program.DeveloperUrl);
                key.SetValue("HelpLink", Program.DeveloperUrl);
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }

            if (onProgress != null) onProgress(100, "Installation complete!");

            if (launchAfter)
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = exeTarget,
                    WorkingDirectory = installDir,
                    UseShellExecute = true
                });
            }
        }

        public static void Uninstall()
        {
            string installDir = GetDefaultInstallDir();
            string desktopLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Program.AppName + ".lnk");
            if (File.Exists(desktopLnk)) File.Delete(desktopLnk);

            string appMenuDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Program.AppName);
            if (Directory.Exists(appMenuDir)) Directory.Delete(appMenuDir, true);

            try { Registry.CurrentUser.DeleteSubKeyTree(Program.UninstallRegKey, false); } catch { }

            string exeTarget = Path.Combine(installDir, "SaharaMotorsERP.exe");
            string icoTarget = Path.Combine(installDir, "sahara-motors-erp-20261224-compact.ico");
            if (File.Exists(exeTarget)) File.Delete(exeTarget);
            if (File.Exists(icoTarget)) File.Delete(icoTarget);
            string legacyIcoTarget = Path.Combine(installDir, "sahara-erp.ico");
            if (File.Exists(legacyIcoTarget)) File.Delete(legacyIcoTarget);
            string priorBrandedIcoTarget = Path.Combine(installDir, "sahara-motors-erp-20261224.ico");
            if (File.Exists(priorBrandedIcoTarget)) File.Delete(priorBrandedIcoTarget);

            string profileDir = Path.Combine(installDir, "BrowserProfile");
            if (Directory.Exists(profileDir))
            {
                try { Directory.Delete(profileDir, true); } catch { }
            }

            string uninstTarget = Path.Combine(installDir, "Uninstall.exe");
            if (File.Exists(uninstTarget))
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = string.Format("/c ping 127.0.0.1 -n 3 > nul & rd /s /q \"{0}\"", installDir),
                    WindowStyle = ProcessWindowStyle.Hidden,
                    CreateNoWindow = true,
                    UseShellExecute = false
                });
            }
        }

        private static void ExtractResource(string resourceName, string destinationPath)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream(resourceName))
            {
                if (s == null) throw new InvalidOperationException("Missing embedded resource: " + resourceName);
                using (FileStream fs = new FileStream(destinationPath, FileMode.Create, FileAccess.Write))
                {
                    s.CopyTo(fs);
                }
            }
        }

        public static Image LoadEmbeddedImage(string resourceName)
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream s = asm.GetManifestResourceStream(resourceName))
                {
                    if (s != null)
                    {
                        using (MemoryStream ms = new MemoryStream())
                        {
                            s.CopyTo(ms);
                            ms.Position = 0;
                            using (Image tmp = Image.FromStream(ms))
                            {
                                return new Bitmap(tmp);
                            }
                        }
                    }
                }
            }
            catch { }
            return null;
        }

        public static Image LoadEmbeddedLogo() { return LoadEmbeddedImage("sahara-logo.png"); }
        public static Image LoadDeveloperLogo() { return LoadEmbeddedImage("dhanam-logo.png"); }
        public static Image LoadHeroShowroom() { return LoadEmbeddedImage("hero-showroom.jpg"); }

        public static Icon LoadEmbeddedIcon()
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream s = asm.GetManifestResourceStream("sahara-erp.ico"))
                {
                    if (s != null)
                    {
                        using (MemoryStream ms = new MemoryStream())
                        {
                            s.CopyTo(ms);
                            ms.Position = 0;
                            using (Icon ic = new Icon(ms))
                            {
                                return (Icon)ic.Clone();
                            }
                        }
                    }
                }
            }
            catch { }
            return SystemIcons.Application;
        }

        private static void CreateShortcut(string shortcutPath, string targetPath, string workingDir, string iconPath, string description, string arguments = "")
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            object shell = Activator.CreateInstance(shellType);
            object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { shortcutPath });
            Type scType = shortcut.GetType();
            scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
            scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workingDir });
            scType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { iconPath + ",0" });
            scType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { description });
            if (!string.IsNullOrEmpty(arguments))
            {
                scType.InvokeMember("Arguments", BindingFlags.SetProperty, null, shortcut, new object[] { arguments });
            }
            scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
        }
    }

    public class SetupForm : Form
    {
        private Image imgHero;
        private Image imgSaharaLogo;
        private Image imgDhanamLogo;

        private TextBox txtInstallDir;
        private Button btnBrowse;
        private CheckBox chkDesktop;
        private CheckBox chkStartMenu;
        private CheckBox chkLaunch;
        private ProgressBar progressBar;
        private Label lblStatus;
        private PictureBox picStatusBadge;
        private Button btnInstall;
        private Button btnCancel;

        public SetupForm()
        {
            Text = Program.AppName + " — Desktop Setup";
            Icon = InstallerEngine.LoadEmbeddedIcon();
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(780, 520);
            BackColor = Color.FromArgb(245, 248, 253);
            Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
            DoubleBuffered = true;

            imgHero = InstallerEngine.LoadHeroShowroom();
            imgSaharaLogo = InstallerEngine.LoadEmbeddedLogo();
            imgDhanamLogo = InstallerEngine.LoadDeveloperLogo();

            BuildUiControls();
        }

        private void BuildUiControls()
        {
            // Left Installation Options (positioned beneath the blue ribbon)
            Panel pathBoxBorder = new Panel
            {
                Location = new Point(28, 286),
                Size = new Size(376, 32),
                BackColor = Color.White
            };
            pathBoxBorder.Paint += (s, e) =>
            {
                using (Pen p = new Pen(Color.FromArgb(203, 213, 225), 1))
                {
                    e.Graphics.DrawRectangle(p, 0, 0, pathBoxBorder.Width - 1, pathBoxBorder.Height - 1);
                }
            };

            txtInstallDir = new TextBox
            {
                Text = InstallerEngine.GetDefaultInstallDir(),
                BorderStyle = BorderStyle.None,
                Location = new Point(10, 7),
                Size = new Size(356, 18),
                Font = new Font("Segoe UI", 9F, FontStyle.Regular),
                ForeColor = Color.FromArgb(30, 41, 59),
                BackColor = Color.White,
                TabStop = false
            };
            txtInstallDir.SelectionStart = txtInstallDir.Text.Length;
            txtInstallDir.SelectionLength = 0;
            pathBoxBorder.Controls.Add(txtInstallDir);
            Controls.Add(pathBoxBorder);

            btnBrowse = new Button
            {
                Text = "Browse...",
                Location = new Point(412, 286),
                Size = new Size(80, 32),
                BackColor = Color.White,
                ForeColor = Color.FromArgb(30, 41, 59),
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9F, FontStyle.Regular),
                Cursor = Cursors.Hand
            };
            btnBrowse.FlatAppearance.BorderColor = Color.FromArgb(203, 213, 225);
            btnBrowse.FlatAppearance.BorderSize = 1;
            btnBrowse.Click += OnBrowseClick;
            Controls.Add(btnBrowse);

            chkDesktop = new CheckBox
            {
                Text = "  Create Desktop shortcut icon (Sahara Motors ERP)",
                Checked = true,
                ForeColor = Color.FromArgb(15, 23, 42),
                BackColor = Color.Transparent,
                Location = new Point(30, 332),
                Size = new Size(455, 24),
                Font = new Font("Segoe UI", 9.25F, FontStyle.Regular)
            };
            Controls.Add(chkDesktop);

            chkStartMenu = new CheckBox
            {
                Text = "  Create Windows Start Menu shortcut",
                Checked = true,
                ForeColor = Color.FromArgb(15, 23, 42),
                BackColor = Color.Transparent,
                Location = new Point(30, 360),
                Size = new Size(455, 24),
                Font = new Font("Segoe UI", 9.25F, FontStyle.Regular)
            };
            Controls.Add(chkStartMenu);

            chkLaunch = new CheckBox
            {
                Text = "  Launch Sahara Motors ERP immediately after install",
                Checked = true,
                ForeColor = Color.FromArgb(15, 23, 42),
                BackColor = Color.Transparent,
                Location = new Point(30, 388),
                Size = new Size(455, 24),
                Font = new Font("Segoe UI", 9.25F, FontStyle.Regular)
            };
            Controls.Add(chkLaunch);

            progressBar = new ProgressBar
            {
                Location = new Point(28, 424),
                Size = new Size(464, 12),
                Visible = false
            };
            Controls.Add(progressBar);

            // Right Developer Branding Card ("A PRODUCT BY — DHANAM TECHNOLOGIES")
            Panel devCard = new Panel
            {
                Location = new Point(512, 206),
                Size = new Size(242, 232),
                BackColor = Color.White
            };
            devCard.Paint += OnPaintDeveloperCard;

            PictureBox devLogo = new PictureBox
            {
                Location = new Point(22, 48),
                Size = new Size(198, 66),
                SizeMode = PictureBoxSizeMode.Zoom,
                BackColor = Color.Transparent,
                Cursor = Cursors.Hand,
                Image = imgDhanamLogo
            };
            devLogo.Click += (s, e) => OpenDeveloperSite();
            devCard.Controls.Add(devLogo);

            Label lblDevRole = new Label
            {
                Text = "Developed & Maintained by",
                UseMnemonic = false,
                Font = new Font("Segoe UI", 8.5F, FontStyle.Regular),
                ForeColor = Color.FromArgb(71, 85, 105),
                BackColor = Color.Transparent,
                TextAlign = ContentAlignment.MiddleCenter,
                Location = new Point(12, 134),
                Size = new Size(218, 18)
            };
            devCard.Controls.Add(lblDevRole);

            Label lblDevBrand = new Label
            {
                Text = "Dhanam Technologies",
                Font = new Font("Segoe UI", 10.5F, FontStyle.Bold),
                ForeColor = Color.FromArgb(15, 23, 42),
                BackColor = Color.Transparent,
                TextAlign = ContentAlignment.MiddleCenter,
                Location = new Point(12, 154),
                Size = new Size(218, 22),
                Cursor = Cursors.Hand
            };
            lblDevBrand.Click += (s, e) => OpenDeveloperSite();
            devCard.Controls.Add(lblDevBrand);

            LinkLabel lnkSite = new LinkLabel
            {
                Text = "www.dhanam-technologies.com",
                Font = new Font("Segoe UI", 8.75F, FontStyle.Regular),
                LinkColor = Color.FromArgb(29, 78, 216),
                ActiveLinkColor = Color.FromArgb(30, 64, 175),
                BackColor = Color.Transparent,
                TextAlign = ContentAlignment.MiddleCenter,
                Location = new Point(12, 186),
                Size = new Size(218, 20),
                LinkBehavior = LinkBehavior.HoverUnderline
            };
            lnkSite.LinkClicked += (s, e) => OpenDeveloperSite();
            devCard.Controls.Add(lnkSite);
            Controls.Add(devCard);

            // Bottom Action Bar
            Panel footerBar = new Panel
            {
                Location = new Point(0, 456),
                Size = new Size(780, 64),
                BackColor = Color.White
            };
            footerBar.Paint += (s, e) =>
            {
                using (Pen p = new Pen(Color.FromArgb(226, 232, 240), 1))
                {
                    e.Graphics.DrawLine(p, 0, 0, footerBar.Width, 0);
                }
            };

            picStatusBadge = new PictureBox
            {
                Location = new Point(28, 21),
                Size = new Size(22, 22),
                BackColor = Color.Transparent
            };
            picStatusBadge.Paint += (s, e) =>
            {
                e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
                using (SolidBrush br = new SolidBrush(Color.FromArgb(22, 163, 74)))
                {
                    e.Graphics.FillEllipse(br, 1, 1, 19, 19);
                }
                using (Pen p = new Pen(Color.White, 2.2F))
                {
                    p.StartCap = LineCap.Round;
                    p.EndCap = LineCap.Round;
                    e.Graphics.DrawLines(p, new[] { new PointF(6, 11), new PointF(9.5f, 14.5f), new PointF(15.5f, 7.5f) });
                }
            };
            footerBar.Controls.Add(picStatusBadge);

            lblStatus = new Label
            {
                Text = "Ready to install.",
                ForeColor = Color.FromArgb(15, 23, 42),
                Font = new Font("Segoe UI", 10F, FontStyle.Regular),
                Location = new Point(56, 22),
                Size = new Size(430, 20)
            };
            footerBar.Controls.Add(lblStatus);

            btnCancel = new Button
            {
                Text = "Cancel",
                Location = new Point(506, 14),
                Size = new Size(98, 36),
                BackColor = Color.White,
                ForeColor = Color.FromArgb(30, 41, 59),
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.5F, FontStyle.Regular),
                Cursor = Cursors.Hand
            };
            btnCancel.FlatAppearance.BorderColor = Color.FromArgb(203, 213, 225);
            btnCancel.FlatAppearance.BorderSize = 1;
            btnCancel.Click += (s, e) => Close();
            footerBar.Controls.Add(btnCancel);

            btnInstall = new Button
            {
                Text = "Install Now",
                Location = new Point(614, 14),
                Size = new Size(140, 36),
                BackColor = Color.FromArgb(29, 78, 216),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.75F, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            btnInstall.FlatAppearance.BorderSize = 0;
            btnInstall.Click += OnInstallClick;
            footerBar.Controls.Add(btnInstall);

            Controls.Add(footerBar);
            AcceptButton = btnInstall;
            Shown += (s, e) => { btnInstall.Focus(); };
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

            // 1. Top Showroom Hero Background (0..186px)
            g.FillRectangle(Brushes.White, 0, 0, ClientSize.Width, 188);
            if (imgHero != null)
            {
                g.DrawImage(imgHero, new Rectangle(0, 0, 780, 188));
            }
            using (Pen divPen = new Pen(Color.FromArgb(226, 232, 240), 1))
            {
                g.DrawLine(divPen, 0, 188, ClientSize.Width, 188);
            }

            // 2. Sahara Motors Official Logo & Header Title (proportional fit)
            if (imgSaharaLogo != null)
            {
                float ratio = Math.Min(152f / imgSaharaLogo.Width, 54f / imgSaharaLogo.Height);
                int dw = (int)(imgSaharaLogo.Width * ratio);
                int dh = (int)(imgSaharaLogo.Height * ratio);
                g.DrawImage(imgSaharaLogo, new Rectangle(24 + (152 - dw) / 2, 14 + (54 - dh) / 2, dw, dh));
            }
            using (Pen sep = new Pen(Color.FromArgb(203, 213, 225), 1.5F))
            {
                g.DrawLine(sep, 188, 18, 188, 66);
            }
            using (Font fTitle = new Font("Segoe UI", 17.5F, FontStyle.Bold))
            using (Font fSub = new Font("Segoe UI", 9.5F, FontStyle.Regular))
            using (SolidBrush brDark = new SolidBrush(Color.FromArgb(15, 23, 42)))
            using (SolidBrush brSub = new SolidBrush(Color.FromArgb(71, 85, 105)))
            {
                g.DrawString("Sahara Motors ERP", fTitle, brDark, 200, 15);
                g.DrawString("Enterprise Resource Planning System", fSub, brSub, 202, 46);
            }

            // 3. Six Module Icon Strip (Sales, Inventory, Service, Customers, Accounts, Reports)
            string[] modLabels = { "Sales", "Inventory", "Service", "Customers", "Accounts", "Reports" };
            int startX = 28;
            int spacing = 74;
            using (Pen icPen = new Pen(Color.FromArgb(30, 64, 175), 1.6F))
            using (Font fMod = new Font("Segoe UI", 8.25F, FontStyle.Regular))
            using (SolidBrush brLabel = new SolidBrush(Color.FromArgb(51, 65, 85)))
            {
                icPen.LineJoin = LineJoin.Round;
                for (int i = 0; i < modLabels.Length; i++)
                {
                    int cx = startX + i * spacing + 22;
                    int cy = 98;
                    DrawModuleIcon(g, icPen, i, cx, cy);
                    SizeF sz = g.MeasureString(modLabels[i], fMod);
                    g.DrawString(modLabels[i], fMod, brLabel, cx - sz.Width / 2f, 117);
                }
            }

            // 4. Angled Royal-Blue Install Ribbon (y=146..226)
            Point[] ribbonPoly = new[]
            {
                new Point(0, 146),
                new Point(502, 146),
                new Point(476, 224),
                new Point(0, 224)
            };
            using (LinearGradientBrush ribBr = new LinearGradientBrush(new Point(0, 146), new Point(502, 224),
                Color.FromArgb(15, 48, 120), Color.FromArgb(29, 78, 216)))
            {
                g.FillPolygon(ribBr, ribbonPoly);
            }
            using (Font fRibTitle = new Font("Segoe UI", 12.5F, FontStyle.Bold))
            using (Font fRibSub = new Font("Segoe UI", 8.75F, FontStyle.Regular))
            using (SolidBrush brLightBlue = new SolidBrush(Color.FromArgb(219, 234, 254)))
            {
                g.DrawString("Install Sahara Motors ERP", fRibTitle, Brushes.White, 26, 154);
                g.DrawString("This will install the Sahara Motors ERP desktop launcher\nand connect securely to the live portal.", fRibSub, brLightBlue, new RectangleF(26, 180, 445, 38));
            }

            // 5. "Install Location:" Label with Folder Badge
            using (Pen fldPen = new Pen(Color.FromArgb(30, 64, 175), 1.5F))
            {
                g.DrawRectangle(fldPen, 30, 262, 15, 11);
                g.DrawLine(fldPen, 30, 262, 35, 259);
                g.DrawLine(fldPen, 35, 259, 40, 262);
            }
            using (Font fSec = new Font("Segoe UI", 9.5F, FontStyle.Bold))
            using (SolidBrush brDark2 = new SolidBrush(Color.FromArgb(15, 23, 42)))
            {
                g.DrawString("Install Location:", fSec, brDark2, 52, 258);
            }
        }

        private void OnPaintDeveloperCard(object sender, PaintEventArgs e)
        {
            Panel p = (Panel)sender;
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

            Rectangle cardRect = new Rectangle(0, 0, p.Width - 1, p.Height - 1);
            using (GraphicsPath path = CreateRoundRect(cardRect, 12))
            {
                g.FillPath(Brushes.White, path);
                using (Pen border = new Pen(Color.FromArgb(219, 234, 254), 1.5F))
                {
                    g.DrawPath(border, path);
                }
            }

            // "A PRODUCT BY" Navy Pill
            Rectangle pillRect = new Rectangle((p.Width - 126) / 2, 14, 126, 22);
            using (GraphicsPath pillPath = CreateRoundRect(pillRect, 6))
            using (SolidBrush brNavy = new SolidBrush(Color.FromArgb(23, 55, 130)))
            using (Font fPill = new Font("Segoe UI", 7.75F, FontStyle.Bold))
            {
                g.FillPath(brNavy, pillPath);
                SizeF sz = g.MeasureString("A PRODUCT BY", fPill);
                g.DrawString("A PRODUCT BY", fPill, Brushes.White,
                    pillRect.X + (pillRect.Width - sz.Width) / 2f,
                    pillRect.Y + (pillRect.Height - sz.Height) / 2f);
            }

            // Subtle divider line between logo and footer text
            using (Pen div = new Pen(Color.FromArgb(241, 245, 249), 1.5F))
            {
                g.DrawLine(div, 24, 124, p.Width - 24, 124);
            }
        }

        private static GraphicsPath CreateRoundRect(Rectangle r, int radius)
        {
            int d = radius * 2;
            GraphicsPath path = new GraphicsPath();
            path.AddArc(r.X, r.Y, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        private static void DrawModuleIcon(Graphics g, Pen pen, int idx, int cx, int cy)
        {
            switch (idx)
            {
                case 0: // Sales bar chart
                    g.DrawRectangle(pen, cx - 8, cy - 1, 4, 8);
                    g.DrawRectangle(pen, cx - 2, cy - 6, 4, 13);
                    g.DrawRectangle(pen, cx + 4, cy - 3, 4, 10);
                    break;
                case 1: // Inventory cube
                    g.DrawPolygon(pen, new[] { new Point(cx, cy - 8), new Point(cx + 8, cy - 4), new Point(cx + 8, cy + 5), new Point(cx, cy + 9), new Point(cx - 8, cy + 5), new Point(cx - 8, cy - 4) });
                    g.DrawLine(pen, cx - 8, cy - 4, cx, cy);
                    g.DrawLine(pen, cx + 8, cy - 4, cx, cy);
                    g.DrawLine(pen, cx, cy, cx, cy + 9);
                    break;
                case 2: // Service wrench
                    g.DrawEllipse(pen, cx - 7, cy - 7, 7, 7);
                    g.DrawLine(pen, cx - 1, cy - 1, cx + 7, cy + 7);
                    break;
                case 3: // Customers
                    g.DrawEllipse(pen, cx - 4, cy - 7, 8, 8);
                    g.DrawArc(pen, cx - 9, cy + 2, 18, 10, 180, 180);
                    break;
                case 4: // Accounts coins
                    g.DrawEllipse(pen, cx - 7, cy - 7, 14, 5);
                    g.DrawArc(pen, cx - 7, cy - 2, 14, 5, 0, 180);
                    g.DrawArc(pen, cx - 7, cy + 3, 14, 5, 0, 180);
                    break;
                default: // Reports document
                    g.DrawRectangle(pen, cx - 7, cy - 8, 14, 17);
                    g.DrawLine(pen, cx - 4, cy - 3, cx + 4, cy - 3);
                    g.DrawLine(pen, cx - 4, cy + 1, cx + 4, cy + 1);
                    g.DrawLine(pen, cx - 4, cy + 5, cx + 1, cy + 5);
                    break;
            }
        }

        private void OnBrowseClick(object sender, EventArgs e)
        {
            using (FolderBrowserDialog fbd = new FolderBrowserDialog())
            {
                fbd.Description = "Select installation folder for Sahara Motors ERP";
                fbd.SelectedPath = Directory.Exists(txtInstallDir.Text) ? txtInstallDir.Text : InstallerEngine.GetDefaultInstallDir();
                if (fbd.ShowDialog(this) == DialogResult.OK && !string.IsNullOrWhiteSpace(fbd.SelectedPath))
                {
                    txtInstallDir.Text = fbd.SelectedPath;
                }
            }
        }

        private static void OpenDeveloperSite()
        {
            try
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = Program.DeveloperUrl,
                    UseShellExecute = true
                });
            }
            catch { }
        }

        private void OnInstallClick(object sender, EventArgs e)
        {
            btnInstall.Enabled = false;
            btnCancel.Enabled = false;
            btnBrowse.Enabled = false;
            txtInstallDir.ReadOnly = true;
            progressBar.Visible = true;
            progressBar.Value = 10;

            try
            {
                InstallerEngine.Install(
                    txtInstallDir.Text,
                    chkDesktop.Checked,
                    chkStartMenu.Checked,
                    chkLaunch.Checked,
                    (pct, msg) =>
                    {
                        progressBar.Value = pct;
                        lblStatus.Text = msg;
                        Application.DoEvents();
                    }
                );

                MessageBox.Show(
                    "Sahara Motors ERP has been installed successfully!\n\nYou can now open it anytime from the Desktop icon.\n\nDeveloped by Dhanam Technologies (" + Program.DeveloperUrl + ")",
                    "Installation Complete",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
                Close();
            }
            catch (Exception ex)
            {
                btnInstall.Enabled = true;
                btnCancel.Enabled = true;
                btnBrowse.Enabled = true;
                txtInstallDir.ReadOnly = false;
                lblStatus.Text = "Installation failed.";
                MessageBox.Show("Installation failed:\n" + ex.Message, "Setup Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}
