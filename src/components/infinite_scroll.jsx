import React, { useEffect, useRef, useState } from "react";

const PAGE_SIZE = 24;
const FIRST_PAGE = 1;

export default function InfiniteScroll() {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(FIRST_PAGE);
  const [attempt, setAttempt] = useState(0);
  // "loading", "ready", "done" or "error"
  const [status, setStatus] = useState("loading");
  const endRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`https://picsum.photos/v2/list?page=${page}&limit=${PAGE_SIZE}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Photos answered ${response.status}`);
        return response.json();
      })
      .then((next) => {
        setPhotos((current) => [...current, ...next]);
        setStatus(next.length < PAGE_SIZE ? "done" : "ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setStatus("error");
      });
    return () => controller.abort();
  }, [page, attempt]);

  // Ask for the next page a little before the end comes into view
  useEffect(() => {
    if (status !== "ready") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setStatus("loading");
        setPage((current) => current + 1);
      },
      { rootMargin: "600px" }
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [status]);

  return (
    <>
      <div className="photos">
        {photos.map((photo) => (
          <a href={photo.url} key={photo.id}>
            <img
              src={`https://picsum.photos/id/${photo.id}/400/300`}
              alt={`Photograph by ${photo.author}`}
              width="400"
              height="300"
              loading="lazy"
            />
            {photo.author}
          </a>
        ))}
      </div>
      <div ref={endRef} />
      <p role="status">
        {status === "loading" && "Loading photos..."}
        {status === "done" && "That's every photo."}
      </p>
      {status === "error" && (
        <p role="alert">
          Couldn't load more photos.{" "}
          <button
            onClick={() => {
              setStatus("loading");
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </p>
      )}
    </>
  );
}
