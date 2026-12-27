import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, Moon, Sun } from 'lucide-react'
import { getTheme, setTheme } from '../lib/theme'

const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']]

/** shadcn/ui's mode toggle, using this app's colours. */
export function ModeToggle() {
  const [theme, setChoice] = useState(getTheme)
  const choose = next => { setTheme(next); setChoice(next) }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-line bg-surface hover:bg-sunken">
        <Sun aria-hidden="true" className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
        <Moon aria-hidden="true" className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Change theme</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-[9rem] rounded border border-ink bg-surface p-1 text-ink">
          <DropdownMenu.RadioGroup value={theme} onValueChange={choose}>
            {THEMES.map(([value, label]) => (
              <DropdownMenu.RadioItem key={value} value={value} className="flex cursor-pointer select-none items-center justify-between rounded px-3 py-2 outline-none data-[highlighted]:bg-sunken data-[state=checked]:font-bold">
                {label}
                <DropdownMenu.ItemIndicator><Check aria-hidden="true" className="h-4 w-4" /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
