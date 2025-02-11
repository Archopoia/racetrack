"use client";

import { useState, useEffect, useRef } from "react";
import { io } from 'socket.io-client';
import styles from '../race-countdown/RaceCountdown.module.css';

const socket = io(process.env.NEXT_PUBLIC_API_URL, {
    query: {
      route: "race-countdown",
    },
  });


export default function leaderBoard(){

    const [remainingTime, setRemainingTime] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [raceMode, setRaceMode] = useState('Danger');
 
   
    useEffect (() => {
    
        socket.on('sessionDataUpdate', (data) => {
            console.log("Session data recieved", data);
            if (data.raceMode !== 'finish'){
                if(data.remainingTime !== undefined) setRemainingTime(data.remainingTime)
            } else {
                setRemainingTime(0);
            }
        });
    
        return () => {
            socket.off('sessionDataUpdate')
            socket.disconnect();
        };
    }, []);

    useEffect(() => {
        document.title = "Race countdown"; // Set the page title dynamically
      }, []);

    function formatTimer(timer){
        if (timer === null || timer === undefined) return null;
        const minutes = Math.floor(timer / 60);
        const seconds = timer % 60;
        return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`
    
    }
    const countdownRef = useRef(null);
    const handleFullScreen = () => {
        if (!document.fullscreenElement) {
            countdownRef.current.requestFullscreen().catch(err => {
                console.error("Error enabling fullscreen:", err);
            });
        } else {
            document.exitFullscreen();
        }
    };
    
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
    
        document.addEventListener("fullscreenchange", handleFullscreenChange);
    
        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
        };
    }, []);
    
    return (
        
        <div ref={countdownRef} className= {styles.bodyWrapper}>
            {!isFullscreen && (
                    <button onClick={handleFullScreen} className={styles.fullScreenButton}>
                        Fullscreen
                    </button>
                )}
            <h1 className= {styles.h1}>Time remaining: </h1>
            <div className= {styles.timer}>{formatTimer(remainingTime)}</div>
            </div>
)
}
