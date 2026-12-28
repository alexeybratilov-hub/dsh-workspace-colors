# Установка Workspace colors — пастельные цвета рабочих областей DSH

Пакет: `dsh-workspace-pastel-colors` · версия `1.3.1` · совместимость с DSH `^0.4.0-rc.1`. Для DSH 0.4 требуется Node.js 24.22.3+ (или 26.13.1+).

## Требования

- DSH Desktop или Web с клиентским UI (React 19).

## 1. Установка из GitHub Release (рекомендуется)

1. Скачайте на странице релизов
   [`dsh-workspace-pastel-colors-1.3.1.tgz`](https://github.com/alexeybratilov-hub/dsh-workspace-colors/releases/latest) и файл
   `SHA256SUMS` из того же релиза.
2. Проверьте целостность архива. В PowerShell:

   ```powershell
   $file = '.\dsh-workspace-pastel-colors-1.3.1.tgz'
   (Get-FileHash $file -Algorithm SHA256).Hash.ToLower()
   Select-String -Path .\SHA256SUMS -Pattern ([regex]::Escape('dsh-workspace-pastel-colors-1.3.1.tgz'))
   ```

   Строка в `SHA256SUMS` должна содержать тот же SHA-256 (сравнение без учёта регистра).
   В Linux/macOS: `sha256sum -c SHA256SUMS`.
3. Установите пакет в профиль DSH (обычно `desktop`):

   ```powershell
   dsh plugin --profile desktop add .\dsh-workspace-pastel-colors-1.3.1.tgz
   ```

   Для другого профиля замените `desktop` на его имя. Если команда `dsh` недоступна в PATH, используйте Plugin Manager в DSH (Plugins → добавить плагин → локальный путь) или `plugin_manager` `action: install_bundle` с абсолютным путём к распакованной папке/архиву.
4. Перезапустите DSH (для клиентских плагинов также обновите страницу). В Plugins или через `plugin_manager list_plugins` убедитесь, что строка плагина активна (`active`).
5. Проверьте работу:
   - Откройте меню «…» рабочей области и выберите цвет; в Settings → Workspace colors проверьте палитру и fill style.

## 2. Установка из исходников

```powershell
git clone https://github.com/alexeybratilov-hub/dsh-workspace-colors.git
cd dsh-workspace-colors
dsh plugin --profile desktop add .
```

Для разработки/сборки: node scripts/build.mjs; npm run check (28 тестов).

## 3. Что нужно знать после установки

- После установки клиентского бандла перезагрузите страницу DSH, если пункт «Workspace colors» не появился сразу.
- Цвет в меню «…» рабочей области: «Цвет» / “Color». Настройки — Settings → Workspace colors; схема конфигурации `formatVersion: 4`, режимы заливки `adaptive`/`static`.
- Версия 1.3.1 — совместимость с DSH `^0.4.0-rc.1`; функциональность 1.3.0 сохранена.

## 4. Обновление и удаление

- **Обновление из релиза:** скачайте новый `.tgz` и `SHA256SUMS`, проверьте хеш. Если DSH не предлагает обновить пакет сам, удалите старую версию и установите новую:

  ```powershell
  dsh plugin --profile desktop remove dsh-workspace-pastel-colors
  dsh plugin --profile desktop add .\dsh-workspace-pastel-colors-1.3.1.tgz
  ```

  Пользовательские данные плагина при этом обычно сохраняются (см. раздел «Безопасность и данные»).
- **Обновление из git:** `git pull` в каталоге плагина, затем `dsh plugin --profile desktop add .` или перезагрузка профиля.
- **Удаление:** `dsh plugin --profile desktop remove dsh-workspace-pastel-colors`; при необходимости удалите данные плагина вручную (см. ниже).

## 5. Безопасность и данные

- Локально хранятся только настройки цветов; сетевых обращений нет.

## 6. Проверка и разработка

- Откройте меню «…» рабочей области и выберите цвет; в Settings → Workspace colors проверьте палитру и fill style.
- node scripts/build.mjs; npm run check (28 тестов).

## Лицензия

MIT. См. файл [LICENSE](LICENSE) в репозитории.
