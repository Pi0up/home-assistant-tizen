using System;
using System.Collections.Generic;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Threading.Tasks;

namespace HomeAssistantTizen
{
    public static class LanDiscovery
    {
        private const int HomeAssistantPort = 8123;

        public static async Task<string> DiscoverHomeAssistantAsync()
        {
            // 1. Try common hostnames first
            string[] hostnames = { "homeassistant.local", "homeassistant" };
            foreach (string host in hostnames)
            {
                if (await ProbeTcpAsync(host, HomeAssistantPort, 800).ConfigureAwait(false))
                {
                    return $"http://{host}:{HomeAssistantPort}";
                }
            }

            // 2. Scan the TV's local /24 IPv4 subnet on port 8123 in fast parallel batches
            string localIp = GetLocalIPv4();
            if (string.IsNullOrEmpty(localIp))
            {
                return null;
            }

            string[] parts = localIp.Split('.');
            if (parts.Length != 4)
            {
                return null;
            }

            string prefix = $"{parts[0]}.{parts[1]}.{parts[2]}.";
            const int batchSize = 32;

            for (int start = 1; start <= 254; start += batchSize)
            {
                var tasks = new List<Task<string>>(batchSize);
                int end = Math.Min(254, start + batchSize - 1);
                for (int i = start; i <= end; i++)
                {
                    string ip = prefix + i;
                    if (ip == localIp) continue;
                    tasks.Add(ProbeIpAsync(ip, HomeAssistantPort, 450));
                }

                string[] results = await Task.WhenAll(tasks).ConfigureAwait(false);
                foreach (string found in results)
                {
                    if (!string.IsNullOrEmpty(found))
                    {
                        return found;
                    }
                }
            }

            return null;
        }

        private static async Task<string> ProbeIpAsync(string ip, int port, int timeoutMs)
        {
            if (await ProbeTcpAsync(ip, port, timeoutMs).ConfigureAwait(false))
            {
                return $"http://{ip}:{port}";
            }
            return null;
        }

        private static async Task<bool> ProbeTcpAsync(string host, int port, int timeoutMs)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    Task connectTask = client.ConnectAsync(host, port);
                    Task completed = await Task.WhenAny(connectTask, Task.Delay(timeoutMs)).ConfigureAwait(false);
                    return completed == connectTask && client.Connected;
                }
            }
            catch
            {
                return false;
            }
        }

        private static string GetLocalIPv4()
        {
            try
            {
                foreach (NetworkInterface ni in NetworkInterface.GetAllNetworkInterfaces())
                {
                    if (ni.OperationalStatus != OperationalStatus.Up) continue;
                    if (ni.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;

                    IPInterfaceProperties props = ni.GetIPProperties();
                    foreach (UnicastIPAddressInformation addr in props.UnicastAddresses)
                    {
                        if (addr.Address.AddressFamily == AddressFamily.InterNetwork &&
                            !IPAddress.IsLoopback(addr.Address))
                        {
                            return addr.Address.ToString();
                        }
                    }
                }
            }
            catch
            {
                // Ignore network interface enumeration errors
            }
            return null;
        }
    }
}
