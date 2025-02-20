# 🏁 Beachside Racetrack Info-Screens

## Table of Contents

- [1. Introduction](#1-introduction)
- [2. Features](#2-features)
- [3. User Interfaces](#3-user-interfaces)
- [4. Installation & Setup](#4-installation--setup)
- [5. Environment Variables](#5-environment-variables)
- [6. Usage Guide](#6-usage-guide)
- [7. Security & Authentication](#7-security--authentication)

---

## 1. Introduction

Beachside Racetrack Info-Screens is a real-time race management system designed to streamline race control, lap tracking, and spectator information at a racetrack.

It provides a set of web-based interfaces for different roles, including safety officials, lap-line observers, and race drivers, allowing seamless coordination without relying on manual paperwork or physical flag bearers.

The system tracks lap times, displays race progress, and updates race modes instantly using Socket.IO for real-time communication.

## 2. Features

### Main Features

✔ Real-time race control using Socket.IO (no polling).  
✔ Secure access using role-based authentication with access keys  
✔ Race sessions management Start, end, and configure races.  
✔ Live leaderboards Display lap times, positions, and race progress.  
✔ Flag system Digital replacement for physical flag bearers.  
✔ Tablet-optimized Lap-line Tracker for easy lap recording.  
✔ Auto-assign drivers to cars in race sessions.  
✔ Race countdown timer (1 min in dev mode, 10 min in prod).

### Extra Features - ADD MORE HERE

✔ Receptionist can manualy assign cars to drivers.  
✔ Session data and countdown timer is persisted after a restart.  
✔ Safety Official can view all upcoming sessions automatically.

---

## 3. User Interfaces

Each interface serves a specific role in the racetrack system.

| Interface          | Route                                                                            | Description                                             |
| ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Front Desk**     | [https:*.ngrok-free.app/front-desk](https:*.ngrok-free.app/front-desk)             | Configure race sessions, add/remove drivers.            |
| **Race Control**   | [https:*.ngrok-free.app/race-control](https:*.ngrok-free.app/race-control)         | Start/end races, change race mode, track race progress. |
| **Lap Tracker**    | [https:*.ngrok-free.app/lap-line-tracker](https:*.ngrok-free.app/lap-line-tracker) | Track when cars cross the lap line.                     |
| **Leaderboard**    | [https:*.ngrok-free.app/leader-board](https:*.ngrok-free.app/leader-board)         | View live race standings, lap times, and flag status.   |
| **Next Race**      | [https:*.ngrok-free.app/next-race](https:*.ngrok-free.app/next-race)               | Show upcoming races and car assignments.                |
| **Race Countdown** | [https:*.ngrok-free.app/race-countdown](https:*.ngrok-free.app/race-countdown)     | Display the remaining time for the current race.        |
| **Race Flag**      | [https:*.ngrok-free.app/race-flags](https:*.ngrok-free.app/race-flags)             | Displays the current race mode as a flag.               |

---

## 4. Installation & Setup

### Prerequisites:

- **Node.js** (v16+ recommended)
- **npm** (or **yarn**)
- **A terminal or command prompt**

### Clone the Repository:

```bash
git clone https://gitea.kood.tech/huguesdepingon/racetrack.git
cd racetrack
```

### Install Dependencies:

```bash
cd nextjs-front
npm install

cd ../nodejs-back
npm install
```
### Start the Ngrok tunnels:
```bash
cd ../nodejs-back
node start-tunnels.js
```
The URLs for tunnels will be shown on the console
### Start the Frontend (Next.js):

```bash
cd nextjs-front
```

Build the application

```bash
npm run build
```

To start Next.js in **production mode**, use:

```bash
npm start
```

To start Next.js in **development mode**, use:

```bash
npm run dev
```

### Start the Backend (Node.js):

To start the server in **production mode** (with a 10-minute timer), use:

```bash
npm start
```

To start the server in **developer mode** (with a 1-minute timer), use:

```bash
npm run dev
```

---

## 5. Environment Variables

The server **will not start** unless the required environment variables are set.

The variables are stored in ./racetrack/nodejs-back/.env file

### Example File for MVP:

```bash
PORT=3001
FRONTEND_URL=https:*.ngrok-free.app
JWT_SECRET=secret
SECURITY_KEY=test
RECEPTIONIST_KEY=test
TRACKER_KEY=test
```

For the dev environment, we have used filler values of "test" for each variable.

---

## 6. Usage Guide

### ⚡ **Creating a Race Session**

1. Log into [/front-desk](https:*.ngrok-free.app/front-desk) using the **Receptionist** account and key.
2. For each driver: add an unique name, click "Add Driver", and assign car number.
3. Once all drivers are added, click "Create Race Session". New race session is created and visible on the right side.
4. You can also edit and delete added sessions using the "Edit" and "Delete" buttons.
   ![Front-Desk](./nextjs-front/app/components/images/front.jpg)

### 🏁 **Starting a Race**

1. Log into [/race-control](https:*.ngrok-free.app/race-control) using the **Safety Official** account and key.
2. Click **"Start Race"**.
3. The **leaderboard updates** and **race mode changes to Safe**.
4. The countdown begins.  
   ![Race-Control](./nextjs-front/app/components/images/control.jpg)

### 🏎 **Recording Lap Times**

1. Log into [/lap-line-tracker](https:*.ngrok-free.app/lap-line-tracker) using the **Lap-line Observer** account and key.
2. As cars pass the lap line, they press the corresponding **large button** for that car.
3. The **leaderboard updates in real time**.
   ![Lap-Line-Tracker](./nextjs-front/app/components/images/tracker.jpg)

### 🚦 **Observing the Race**

There are four screens for observing the race:

1. Open [/leader-board](https:*.ngrok-free.app/leader-board) to see who has currenty the fastest lap.
   ![Leader-Board](./nextjs-front/app/components/images/leader.jpg)

2. Open [/next-race](https:*.ngrok-free.app/next-race) to see upcoming race sessions and drivers info.
   ![Next-Race](./nextjs-front/app/components/images/next.jpg)

3. Open [/race-countdown](https:*.ngrok-free.app/race-countdown) to see how much time is to the end of the race.
   ![Race-Countdown](./nextjs-front/app/components/images/countdown.jpg)

4. Open [/race-flags](https:*.ngrok-free.app/next-race) to see current race mode flags.
   ![Race-Flags](./nextjs-front/app/components/images/flags.jpg)

### 🏆 **Ending a Race**

1. Log into [/race-control](https:*.ngrok-free.app/race-control) using the **Safety Official** account and key.
2. Click **"End Race"**.
3. The race mode changes to **"Finish"**, and the **chequered flag** is displayed.
4. Race results are saved, and the next race session is prepared.
5. Once all drivers are in pit, click **"End Session"**.
   ![End-Race](./nextjs-front/app/components/images/end.jpg)

---

## 7. Security & Authentication

- **All employee interfaces require an access key** before they can be used.
- If an **incorrect access key** is entered, the system:
  - Waits **500ms** before responding.
  - Displays an **error message**.
  - **Re-prompts** the user for a valid key.
