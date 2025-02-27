export default function Home() {
  return (
    <>
      <h1>Yay, Next.js is running!</h1>

      <h2>Ngrok:</h2>

      <p>
        <strong>Frontend:</strong>{" "}
        <a
          href={process.env.NEXT_FRONT_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}
        </a>
      </p>
      <p>
        <strong>Backend:</strong>{" "}
        <a
          href={process.env.NEXT_PUBLIC_API_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_PUBLIC_API_URL}
        </a>
      </p>

      <h2>Private:</h2>
      <p>
        <strong>Front Desk:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/front-desk`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/front-desk
        </a>
      </p>
      <p>
        <strong>Race Control:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/race-control`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/race-control
        </a>
      </p>
      <p>
        <strong>Lap-Line Tracker:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/lap-line-tracker`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/lap-line-tracker
        </a>
      </p>

      <h2>Public:</h2>
      <p>
        <strong>Leader Board:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/leader-board`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/leader-board
        </a>
      </p>
      <p>
        <strong>Next Race:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/next-race`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/next-race
        </a>
      </p>
      <p>
        <strong>Race Countdown:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/race-countdown`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/race-countdown
        </a>
      </p>
      <p>
        <strong>Race Flag:</strong>{" "}
        <a
          href={`${process.env.NEXT_FRONT_URL}/race-flags`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {process.env.NEXT_FRONT_URL}/race-flags
        </a>
      </p>
    </>
  );
}
