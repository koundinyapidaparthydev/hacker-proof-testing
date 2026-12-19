import React, { useEffect, useState } from 'react'
import { Download, Monitor, Smartphone, Tablet } from 'lucide-react'

const portable = location.protocol === 'file:' || !document.querySelector('link[rel="manifest"]')
const available = !portable && window.isSecureContext && 'serviceWorker' in navigator

export function useInstall() {
  const [installed, setInstalled] = useState(
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
  const [prompt, setPrompt] = useState(null)
  const [status, setStatus] = useState('Preparing offline access…')
  useEffect(() => {
    if (!available) return
    function offer(event) {
      event.preventDefault()
      setPrompt(event)
    }
    function accepted() { setInstalled(true); setPrompt(null) }
    function failed() { setStatus('Offline setup failed. Check browser permissions and reload.') }
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', accepted)
    navigator.serviceWorker.register('./sw.js').then(registration => {
      const worker = registration.active || registration.installing || registration.waiting
      if (!worker) return failed()
      function check() {
        if (worker.state === 'activated') setStatus('Offline shell ready in this browser.')
        else if (worker.state === 'redundant') failed()
        else return
        worker.removeEventListener('statechange', check)
      }
      worker.addEventListener('statechange', check)
      check()
    }).catch(failed)
    return () => {
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', accepted)
    }
  }, [])
  async function request() {
    setPrompt(null)
    try { await prompt.prompt() } catch { setStatus('Use your browser menu to install.') }
  }
  return { installed, request: prompt && request, status }
}

export function Install({ installed, request, status }) {
  return <>
    <p>Install the web app for a separate window and offline reviews. This does not grant hardware access or run tests.</p>
    <div className="hint" role="status">
      <b>{installed ? 'Running as an app' : 'Use HTTPS or localhost'}</b>
      {portable ? 'Direct files and development builds are not installable. In the extracted ZIP, run python3 launch.py and open http://localhost:4179 on that computer.'
        : available ? status : 'Offline installation is unavailable here. Open the production site in a supported browser on HTTPS or localhost.'}
    </div>
    {request && !installed && <button className="primary" onClick={request}><Download/>Install now</button>}
    <div className="guidance">
      <Monitor/><div><b>Desktop</b><small>Chrome or Edge: use the address bar install icon or browser menu. On recent macOS, Safari → File → Add to Dock.</small></div>
      <Smartphone/><div><b>Android</b><small>Chrome → ⋮ → Add to Home screen → Install. If only a shortcut is offered, check browser support.</small></div>
      <Tablet/><div><b>iPhone &amp; iPad</b><small>Safari → Share → Add to Home Screen. Enable Open as Web App if offered, then tap Add.</small></div>
    </div>
    <p>On another device, open a trusted HTTPS copy of the production site. Localhost is device-specific. Open once online and check offline readiness in the installed app.</p>
    <small>Guest reviews stay in this browser profile. Installed apps may have separate storage. Portable files may share storage. Signing in requires the full server and a connection; guest records aren’t uploaded.</small>
    {!portable && <a className="download" href="./hackerproof.html" download="hackerproof.html">
      <Download/>Download portable HTML
    </a>}
  </>
}
