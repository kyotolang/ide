**[English](#english) | [Русский](#russian)**

---

<a id="english"></a>
# Kyoto for VS Code (EN)

This extension recognizes `.kyo` files, colors Kyoto syntax, and integrates with the Kyoto language server to provide diagnostics, completion, hover, and go-to-definition.

The syntax grammar works independently, even if the language server is unavailable.

## Table of Contents
- [Prerequisites](#prerequisites)
- [Installation in WSL](#installation-in-wsl)
- [Configuration](#configuration)
- [Updating](#updating)
- [Development](#development)
- [Known Limitations](#known-limitations)

### Prerequisites

Because this extension is a thin client, you must have the following available in your environment (WSL/Linux):
1. **Kyoto Compiler** built and accessible.
2. **Kyoto Language Server** (which resides in the compiler's repository under `editor/server.js`).
3. **Node.js** available on `PATH` (required to run the language server).

### Installation in WSL

From the extension repository in WSL:

```sh
bash package-vsix.sh
code --install-extension kyoto-language-<version>-linux-x64.vsix --force
```

Once installed in the WSL VS Code host, any WSL project can use Kyoto editor features. Open projects with `code .` from WSL or **WSL: Open Folder in WSL**. A Kyoto project needs a `kyoto.mod` in its root, for example `module myproject;`.

### Configuration

By default, the extension tries to run `kyoto lsp`, which tells the compiler to start its bundled language server. The extension looks for the compiler in the workspace `build/bin/kyoto`, or in your system `PATH`.

If you have a custom setup, configure the following in your VS Code `settings.json`:

```json
{
  "kyoto.compilerPath": "/absolute/path/to/kyoto"
}
```

After changing this setting, run **Developer: Reload Window** to restart the server.

### Updating

- **Updating the compiler or language server**: Simply rebuild your compiler or `git pull` your compiler repository. Reload the VS Code window. You **do not** need to rebuild or reinstall the VSIX.
- **Updating the extension**: Rebuild the VSIX and reinstall it only when the syntax highlighting (`tmLanguage`), extension configuration, or client logic (`extension.js`) changes.

### Development

To try the extension during development, open this `kyoto-vscode` folder in VS Code and press **F5**. In the new development window, open a Kyoto project.

### Known Limitations

The server reports UTF-16 positions to VS Code and converts the compiler's UTF-8 byte ranges. It rechecks open documents after edits.
Completion currently covers direct imported members, visible fields of named struct values, local names, and keywords. Chained field expressions and incomplete import paths require further compiler support.

---

<a id="russian"></a>
# Kyoto для VS Code (RU)

Это расширение распознает файлы `.kyo`, подсвечивает синтаксис Kyoto и интегрируется с языковым сервером Kyoto для обеспечения диагностики, автодополнения, подсказок (hover) и перехода к определению (go-to-definition).

Подсветка синтаксиса работает независимо, даже если языковой сервер недоступен.

## Оглавление
- [Требования](#требования)
- [Установка в WSL](#установка-в-wsl)
- [Настройка](#настройка)
- [Обновление](#обновление)
- [Разработка](#разработка)
- [Известные ограничения](#известные-ограничения)

### Требования

Поскольку это расширение является тонким клиентом, в вашей среде (WSL/Linux) должно быть доступно следующее:
1. **Компилятор Kyoto**, собранный и доступный для запуска.
2. **Языковой сервер Kyoto** (который находится в репозитории компилятора по пути `editor/server.js`).
3. **Node.js**, доступный в `PATH` (необходим для запуска языкового сервера).

### Установка в WSL

Из репозитория с расширением в WSL:

```sh
bash package-vsix.sh
code --install-extension kyoto-language-<version>-linux-x64.vsix --force
```

После установки в VS Code (в WSL) любой WSL-проект может использовать возможности редактора Kyoto. Открывайте проекты с помощью `code .` из WSL или через **WSL: Open Folder in WSL**. Для проекта Kyoto нужен файл `kyoto.mod` в корне, например, `module myproject;`.

### Настройка

По умолчанию расширение пытается запустить `kyoto lsp`, что дает компилятору команду запустить свой встроенный языковой сервер. Расширение ищет компилятор в рабочей области по пути `build/bin/kyoto` или в вашей системной переменной `PATH`.

Если у вас нестандартная настройка, укажите путь в `settings.json` VS Code:

```json
{
  "kyoto.compilerPath": "/абсолютный/путь/к/kyoto"
}
```

После изменения этой настройки выполните **Developer: Reload Window** (Перезагрузить окно), чтобы перезапустить сервер.

### Обновление

- **Обновление компилятора или языкового сервера**: Просто пересоберите компилятор или сделайте `git pull` в репозитории компилятора. Перезагрузите окно VS Code. Вам **не нужно** пересобирать или переустанавливать VSIX.
- **Обновление расширения**: Пересобирайте VSIX и переустанавливайте его только тогда, когда меняется подсветка синтаксиса (`tmLanguage`), настройки расширения или логика клиента (`extension.js`).

### Разработка

Чтобы попробовать расширение в процессе разработки, откройте папку `kyoto-vscode` в VS Code и нажмите **F5**. В новом окне разработки откройте проект Kyoto.

### Известные ограничения

Сервер передает позиции в кодировке UTF-16 в VS Code и конвертирует байтовые диапазоны UTF-8 от компилятора. Он перепроверяет открытые документы после редактирования.
В настоящее время автодополнение охватывает прямые импортированные члены, видимые поля именованных структур, локальные имена и ключевые слова. Цепочки полей (chained field expressions) и незавершенные пути импорта требуют дальнейшей доработки компилятора.