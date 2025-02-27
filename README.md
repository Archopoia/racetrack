# 🏁 Beachside Racetrack Info-Screens

## Table of Contents

- [1. Introduction](#1-introduction)
- [2. Features](#2-features)
- [3. Technologies Used](#3-technologies-used)
- [4. User Interfaces](#4-user-interfaces)
- [5. Installation & Setup](#5-installation--setup)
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

### Extra Features

✔ Receptionist can manualy assign cars to drivers.  
✔ Session data and countdown timer is persisted after a restart.  
✔ Safety Official can view all upcoming sessions automatically.  
✔ Storing past race session data for reporting and analytics.

---

## 3. Technologies Used

This project leverages several key technologies to provide a robust and real-time race management system:

- **Node.js**: Used for the backend server to handle API requests, manage race sessions, and provide real-time updates using Socket.IO.
- **Express.js**: A web application framework for Node.js, used to build the backend API and handle HTTP requests.
- **Next.js**: A React framework used for building the frontend user interfaces, providing server-side rendering and static site generation.
- **React**: A JavaScript library for building user interfaces, used in conjunction with Next.js to create dynamic and responsive web pages.
- **Socket.IO**: Enables real-time, bidirectional communication between the server and clients, used for updating race progress and other real-time data.
- **Ngrok**: Provides secure tunnels to localhost, allowing the frontend interfaces to be accessible from the internet with dynamic URLs.

## 4. User Interfaces

🚨 User interfaces are accessible from dynamic Ngrok URLs from the Internet.

Each interface serves a specific role in the racetrack system.

| Interface          | Route                                    | Description                                             |
| ------------------ | ---------------------------------------- | ------------------------------------------------------- |
| **Front Desk**     | https:\*.ngrok-free.app/front-desk       | Configure race sessions, add/remove drivers.            |
| **Race Control**   | https:\*.ngrok-free.app/race-control     | Start/end races, change race mode, track race progress. |
| **Lap Tracker**    | https:\*.ngrok-free.app/lap-line-tracker | Track when cars cross the lap line.                     |
| **Leaderboard**    | https:\*.ngrok-free.app/leader-board     | View live race standings, lap times, and flag status.   |
| **Next Race**      | https:\*.ngrok-free.app/next-race        | Show upcoming races and car assignments.                |
| **Race Countdown** | https:\*.ngrok-free.app/race-countdown   | Display the remaining time for the current race.        |
| **Race Flag**      | https:\*.ngrok-free.app/race-flags       | Displays the current race mode as a flag.               |

PS! The exact Ngrok frontend domain is dynamic and regenerated during every start.

✅ To find the Ngrok domain, run the Ngrok script: `node ./racetrack/nodejs-back/start-tunnels.js`

![Ngrok](./nextjs-front/app/components/images/ngrok.png)

---

## 5. Installation & Setup

### 5.0. Prerequisites:

- **Ngrok account and auth token**
- **Node.js** (v16+ recommended)
- **npm** (or **yarn**)
- **A terminal or command prompt**

### 5.1. Clone the Repository:

```bash
git clone https://gitea.kood.tech/huguesdepingon/racetrack.git
```

### 5.2. Install Dependencies:

```bash
cd ./racetrack/nextjs-front
npm install

cd ../nodejs-back
npm install
```

### 5.3. Create the .env file for Environment Variables:

The server **will not start** unless the required environment variables are set.

The variables are stored in ./racetrack/nodejs-back/.env file

1. Create a new file named .env in the `nodejs-back` directory:

```bash
touch .env
```

2. Open the .env file and add the following content:

```bash
PORT=3001
FRONTEND_URL=http://localhost:3000/
JWT_SECRET=secret
SECURITY_KEY=test
RECEPTIONIST_KEY=test
TRACKER_KEY=test
```

**PS! For the dev environment, we have used filler values of "test" for each variable.**

### 5.4. Setup the Ngrok token:

- **Step 1.** Create Ngrok acccount on https://dashboard.ngrok.com/signup
- **Step 2.** Copy auth token from main login page:

  ```bash
  Example auth token: 2tFp20QciYRBDu8VI8vNUL04DEv_WMLx1giHxPsRsf4vrV5E
  ```

- **Step 3.** Replace your token with existing token on first line of `./racetrack/nodejs-back/ngrok.yml`

**PS! This is required because of the Ngrok free tier limitations. Thanks for understanding.**

### 5.5. Start the Ngrok tunnels:

```bash
node start-tunnels.js
```

The URLs for tunnels will be shown on the console.

### 5.6. Start the Frontend (Next.js):

Open separate terminal window and go to `nextjs-front`

```bash
cd ./racetrack/nextjs-front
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

### 5.7. Start the Backend (Node.js):

Open separate terminal window and go to `nodejs-back`

```bash
cd ./racetrack/nodejs-back
```

To start the server in **production mode** (with a 10-minute timer), use:

```bash
npm start
```

To start the server in **developer mode** (with a 1-minute timer), use:

```bash
npm run dev
```

---

## 6. Usage Guide

### ⚡ **Creating a Race Session**

1. Log into `/front-desk` using the **Receptionist** account and key.
2. For each driver: add an unique name, click "Add Driver", and assign car number.
3. Once all drivers are added, click "Create Race Session". New race session is created and visible on the right side.
4. You can also edit and delete added sessions using the "Edit" and "Delete" buttons.
   ![Front-Desk](./nextjs-front/app/components/images/front.jpg)

### 🏁 **Starting a Race**

1. Log into `/race-control` using the **Safety Official** account and key.
2. Click **"Start Race"**.
3. The **leaderboard updates** and **race mode changes to Safe**.
4. The countdown begins.  
   ![Race-Control](./nextjs-front/app/components/images/control.jpg)

### 🏎 **Recording Lap Times**

1. Log into `/lap-line-tracker` using the **Lap-line Observer** account and key.
2. As cars pass the lap line, they press the corresponding **large button** for that car.
3. The **leaderboard updates in real time**.
   ![Lap-Line-Tracker](./nextjs-front/app/components/images/tracker.jpg)

### 🚦 **Observing the Race**

There are four screens for observing the race:

1. Open `/leader-board` to see who has currenty the fastest lap.
   ![Leader-Board](./nextjs-front/app/components/images/leader.jpg)

2. Open `/next-race` to see upcoming race sessions and drivers info.
   ![Next-Race](./nextjs-front/app/components/images/next.jpg)

3. Open `/race-countdown` to see how much time is to the end of the race.
   ![Race-Countdown](./nextjs-front/app/components/images/countdown.jpg)

4. Open `/race-flags` to see current race mode flags.
   ![Race-Flags](./nextjs-front/app/components/images/flags.jpg)

### 🏆 **Ending a Race**

1. Log into `/race-control` using the **Safety Official** account and key.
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
