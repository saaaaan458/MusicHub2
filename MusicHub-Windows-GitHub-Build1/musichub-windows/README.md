# MusicHub — Windows desktop starter

## Что уже реализовано
- Electron desktop shell with Windows NSIS installer configuration.
- Локальная регистрация и вход по email/паролю.
- SQLite database in the current Windows user's Electron application-data folder.
- Хеширование паролей bcrypt.
- Создание плейлистов, импорт локальных аудиофайлов, воспроизведение, лайки и история.
- YouTube video playback through the official YouTube privacy-enhanced embed player.

## Требования
- Windows 10/11 x64
- Node.js 20 LTS or newer
- Internet connection for installing npm packages

## Запуск в режиме разработки
1. Установите Node.js с https://nodejs.org/
2. Распакуйте архив.
3. Откройте PowerShell в папке проекта.
4. Выполните:
   ```powershell
   npm install
   npm start
   ```

## Сборка EXE
В PowerShell в папке проекта:
```powershell
npm run build:win
```
Установщик появится в папке `dist/` с именем вида `MusicHub Setup 1.0.0.exe`.

## Где хранятся данные
SQLite-файл `musichub.sqlite` создаётся в Electron `userData` каталоге Windows. Удаление приложения не обязательно удаляет пользовательские данные; перед переустановкой не удаляйте эту папку, если хотите сохранить библиотеку.

## Важные ограничения первой версии
- Это локальные аккаунты на одном ПК, не облачная регистрация. Для единого аккаунта на нескольких компьютерах нужен сервер, HTTPS API и удалённая база PostgreSQL.
- YouTube-видео открываются по ссылке или ID. Поиск по каталогу, лайки/комментарии YouTube и подписки требуют YouTube Data API v3 и OAuth-проекта.
- Spotify и SoundCloud пока не подключены. Для них нужны официальные developer credentials, OAuth и соблюдение условий платформ.
- Фоновое воспроизведение и управление с системного экрана блокировки не реализованы.
- Для production-релиза необходимо добавить подпись кода, полноценную обработку ошибок, резервное копирование БД, CSP без внешнего шрифта и тестирование на целевых Windows-системах.

## Структура
- `main.cjs` — Electron main process, SQLite и IPC.
- `preload.cjs` — безопасный мост IPC.
- `src/` — интерфейс и renderer.


## Запуск через BAT
Для обычного запуска дважды нажмите `ЗАПУСТИТЬ-MusicHub.bat`. При первом запуске BAT установит npm-зависимости автоматически. Требуется Node.js LTS.

## Сборка EXE через BAT
Дважды нажмите `СОБРАТЬ-EXE.bat`. После успешной сборки установщик будет в `dist`.


## Build the EXE automatically with GitHub Actions
This project includes `.github/workflows/build-windows.yml`.
1. Create a GitHub repository and upload the contents of this project folder.
2. Open the repository's **Actions** tab.
3. Select **Build MusicHub Windows installer** and click **Run workflow** (or push to `main`).
4. When the workflow finishes, open its run and download the `MusicHub-Windows-Installer` artifact. It contains the Windows `.exe` installer.

## Исправления интерфейса (обновление)
- Окно входа/регистрации можно закрыть крестиком, кликом по фону или клавишей Esc; приложение открывается без обязательной авторизации.
- Добавлены плавные анимации экранов, карточек, списков и диалога с поддержкой prefers-reduced-motion.
- Улучшен разбор ссылок YouTube (watch, youtu.be, shorts, embed, live), добавлена проверка ID и сообщение об ошибке.
- Исправлена обработка очереди аудио и добавлены события состояния воспроизведения.


## MusicHub 1.2.0
- Music discovery search shortcuts for SoundCloud, Spotify and YouTube Music.
- Official SoundCloud and Spotify embeds for supported public links.
- Profile page with local avatar, banner and bio.
- Settings for dark/light theme, custom accent, background image/gradient and button shape.

Provider search opens official provider pages. Full catalog aggregation and in-app streaming require developer credentials and OAuth. Spotify playback is subject to platform rules; YouTube Music has no public music-streaming API. No scraping or restriction bypass is used. Profile images and appearance settings are stored locally on this PC.
