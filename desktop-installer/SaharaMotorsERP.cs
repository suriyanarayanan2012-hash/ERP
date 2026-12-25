using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Sahara Motors ERP")]
[assembly: AssemblyDescription("Desktop Portal Launcher for Sahara Motors W.L.L. ERP — Developed by Dhanam Technologies (https://dhanam-technologies.com/)")]
[assembly: AssemblyCompany("Dhanam Technologies")]
[assembly: AssemblyProduct("Sahara Motors ERP")]
[assembly: AssemblyCopyright("© 2026 Dhanam Technologies • Built for Sahara Motors W.L.L.")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace SaharaMotorsDesktop
{
    static class Program
    {
        private const string PortalUrl = "https://erp.saharamotorsbh.com/login.html?app=1";

        [STAThread]
        static void Main(string[] args)
        {
            try
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "SaharaMotorsERP",
                    "BrowserProfile"
                );
                Directory.CreateDirectory(profileDir);

                string browserPath = FindAppModeBrowser();
                if (!string.IsNullOrEmpty(browserPath))
                {
                    var psi = new ProcessStartInfo
                    {
                        FileName = browserPath,
                        Arguments = string.Format(
                            "--app={0} --user-data-dir=\"{1}\" --window-size=1366,860",
                            PortalUrl,
                            profileDir
                        ),
                        UseShellExecute = true
                    };
                    Process.Start(psi);
                    return;
                }

                // Fallback to default Windows browser if Edge/Chrome are missing
                Process.Start(new ProcessStartInfo
                {
                    FileName = PortalUrl,
                    UseShellExecute = true
                });
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to open Sahara Motors ERP (" + PortalUrl + ").\n\nDetails: " + ex.Message,
                    "Sahara Motors ERP",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static string FindAppModeBrowser()
        {
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

            string[] candidates = new string[]
            {
                // Microsoft Edge
                Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(local, @"Microsoft\Edge\Application\msedge.exe"),
                // Google Chrome
                Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(local, @"Google\Chrome\Application\chrome.exe"),
                // Brave Browser
                Path.Combine(pf, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                Path.Combine(pf86, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                Path.Combine(local, @"BraveSoftware\Brave-Browser\Application\brave.exe")
            };

            foreach (string c in candidates)
            {
                if (!string.IsNullOrEmpty(c) && File.Exists(c))
                    return c;
            }

            string[] regBrowsers = new string[]
            {
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe",
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe"
            };

            foreach (string subKey in regBrowsers)
            {
                string found = ReadRegDefault(Registry.LocalMachine, subKey) ?? ReadRegDefault(Registry.CurrentUser, subKey);
                if (!string.IsNullOrEmpty(found) && File.Exists(found))
                    return found;
            }

            return null;
        }

        private static string ReadRegDefault(RegistryKey root, string subKey)
        {
            try
            {
                using (RegistryKey key = root.OpenSubKey(subKey))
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
    }
}
