# 🤖 Voice + Vision Robot Commander

A web app that controls a simulated 2D robot with voice or text commands. It detects objects through the webcam and moves the robot towards the one you ask for.

![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=flat&logo=tensorflow&logoColor=white)

## ✨ Features

- 🎤 Voice commands in Spanish (Web Speech API), with text input as an alternative
- 👁️ Real-time object detection in the browser (TensorFlow.js + COCO-SSD)
- 🧠 Command interpretation with Google Gemini
- 🎯 Robot and target visualization on a canvas
- 📝 Command history and status panel

## 🏗️ How it works

An orchestrator runs four modules ("agents") in sequence:

| Step | Agent | Responsibility |
|---|---|---|
| 1 | Speech | Uses Gemini to extract the intent from the command |
| 2 | Vision | Matches the requested object against the camera detections |
| 3 | Planner | Computes the turn and movement towards the target |
| 4 | Executor | Moves the simulated robot |

## 💬 Example commands

```
"Ve hacia la persona"    (go to the person)
"Busca el objeto rojo"   (find the red object)
```

## 🚀 Getting started

**Requirements:** [Bun](https://bun.sh) or Node.js 20.19+, a webcam, a browser with Web Speech API support (Chrome or Edge recommended) and a [Google Gemini API key](https://aistudio.google.com/app/apikey).

```bash
git clone https://github.com/JoseMcmW/robot-commander.git
cd robot-commander
bun install        # or: npm install
cp .env.example .env
bun run dev        # or: npm run dev
```

Add your key to `.env`:

```env
VITE_GEMINI_API_KEY=your_api_key
```

> ⚠️ Variables prefixed with `VITE_` are bundled into the client code. Use this setup for local development only; a public deployment needs a backend that keeps the key private.

## 📁 Project structure

```
src/
├── agents/       # orchestrator, speech, vision, planner, executor, Gemini client
├── components/   # webcam capture, voice input, robot canvas
├── ml/           # object and color detection
├── store/        # global state (Zustand)
├── types/
└── utils/
```

## 📄 License

[MIT](LICENSE)

## 👤 Author

**Jose Centeno** · [GitHub](https://github.com/JoseMcmW) · [LinkedIn](https://linkedin.com/in/josemcentenoc)
