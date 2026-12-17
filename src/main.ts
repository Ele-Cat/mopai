import { win } from './services/desktop'
import { loadSettings } from './services/storage'

const splash = document.getElementById('startup')!
let shown = false
function reveal() {
  if (!win || shown) return
  shown = true
  void win.show().catch(console.error)
}

// Fast starts go straight to the workspace. Hidden WebViews may suspend rAF.
const revealTimer = window.setTimeout(reveal, 120)
function showProblem(message: string) {
  splash.classList.add('failed')
  splash.querySelector('[role=status]')!.textContent = message
  splash.querySelector('a')!.hidden = false
  reveal()
}
const watchdog = window.setTimeout(
  () => showProblem('启动时间较长，请稍候或重新加载。'),
  10000,
)

async function start() {
  performance.mark('mopai:entry')
  const settings = loadSettings()
    .catch(() => null)
    .finally(() => performance.mark('mopai:settings'))
  const [{ mountWorkspace }, saved] = await Promise.all([
    import('./workspace'),
    settings,
  ])
  performance.mark('mopai:mount')
  mountWorkspace(saved)
  performance.mark('mopai:ready')
  splash.remove()
  reveal()
}

void start()
  .catch((error) => {
    console.error(error)
    showProblem('工作台启动失败，请重新加载。')
  })
  .finally(() => {
    clearTimeout(revealTimer)
    clearTimeout(watchdog)
  })
