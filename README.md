# 🤖 Voice + Vision Robot Commander

A web app that controls a simulated 3D robot car with voice or text commands. Ask it to go to an object and a graph of agents interprets the command, finds the object (in a virtual scene or through your webcam), plans the route and drives there.

**[▶ Live demo](https://robot-commander.vercel.app)** (no install, no API key; commands are in Spanish)

![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat&logo=three.js&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph.js-1C3C3C?style=flat&logo=langchain&logoColor=white)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=flat&logo=tensorflow&logoColor=white)

## ✨ Features

- 🎤 Voice commands in Spanish (Web Speech API), with text input as an alternative
- 🧠 Simple commands are parsed locally with rules; free-form language goes to Google Gemini
- 🕸️ Agents orchestrated with LangGraph.js, with a live view of the graph while it runs
- 👁️ Two object sources: a virtual scene, or your webcam with in-browser detection (TensorFlow.js + COCO-SSD)
- 🚗 3D robot car modeled in code with Three.js, plus a minimap with its position and heading
- 📱 Responsive single-screen UI with status, command history and a command help dialog

## 🏗️ How it works

```mermaid
flowchart LR
    A([Voice or text]) --> S[Speech<br/>rules or Gemini]
    S -->|go to / face an object| V[Vision<br/>find the target]
    S -->|anything else| P[Planner<br/>turn and distance]
    V --> P
    P -->|there are actions| X[Executor<br/>move the robot]
    P -->|nothing to do| E([End])
    X --> E
```

| Agent | Responsibility |
|---|---|
| Speech | Turns the command into a typed intent (validated with Zod), using local rules first and Gemini for free-form language |
| Vision | Matches the requested object and/or color against the virtual objects or the camera detections |
| Planner | Computes the turn and the distance to the target |
| Executor | Moves the simulated robot |

The camera feed is processed in the browser and never uploaded. Free-form commands are sent to Gemini as text. Voice recognition is handled by the browser's Web Speech API, which in some browsers uses a cloud service.

## 💬 Commands

| Action | Example |
|---|---|
| Move forward | `avanza 3 pasos` |
| Move backward | `retrocede 2 pasos` |
| Turn | `gira a la izquierda 90`, `gira a la derecha 30` |
| Face an object | `gira hacia la persona` |
| Go to an object | `ve hacia la silla` |
| Find by color | `busca el objeto rojo` (red, blue, green or yellow) |
| Object and color | `ve hacia la botella verde` |
| Stop | `detente` |
| Free-form (Gemini) | `tengo sed, llévame a algo para tomar` |

One action per command. The virtual scene has a green bottle, a red chair and a blue person; with the camera you can ask for any of the 80 COCO-SSD classes.

## 🚀 Getting started

**Requirements:** [Bun](https://bun.sh) or Node.js 20.19+. Voice input needs a browser with Web Speech API support (Chrome or Edge recommended). The webcam is optional.

```bash
git clone https://github.com/JoseMcmW/robot-commander.git
cd robot-commander
bun install        # or: npm install
bun run dev        # or: npm run dev
```

It works without configuration in demo mode, which understands the simple commands. To try free-form language locally, copy `.env.example` to `.env` and add a [Gemini API key](https://aistudio.google.com/apikey):

```env
VITE_GEMINI_API_KEY=your_api_key
```

This variable is only read by the dev server; production builds don't include it.

### Scripts

| Command | Description |
|---|---|
| `bun run dev` | Development server |
| `bun run build` | Type check and production build |
| `bun run test` | Unit tests (Vitest) |
| `bun run lint` | ESLint |

## ☁️ Deployment

The demo runs on Vercel. In production the browser calls a serverless function ([`api/interpret.ts`](api/interpret.ts)) that holds the key and applies a basic rate limit. To deploy your own, import the repo in Vercel and set `GEMINI_API_KEY` (**without** the `VITE_` prefix) as an environment variable. Without it, simple commands keep working.

## 📁 Project structure

```
api/              # serverless Gemini proxy (production)
src/
├── agents/       # LangGraph graph, agents, rule parser, Gemini client
├── components/   # UI, webcam capture, voice input
│   └── scene/    # 3D scene, robot model, minimap, virtual objects
├── ml/           # object and color detection
├── store/        # global state (Zustand)
├── types/
├── utils/
└── __tests__/
```

## 📄 License

[MIT](LICENSE)

## 👤 Author

**Jose Centeno** · [GitHub](https://github.com/JoseMcmW) · [LinkedIn](https://linkedin.com/in/josemcentenoc)
