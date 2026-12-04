import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import "../styles/tooltip.css";

export default function Tooltip({
    text,
    position = "top",
    children,
    delay = 120,
    className = "",
    clickable = false
}) {
    const [show, setShow] = useState(false);
    const [pinned, setPinned] = useState(false);

    const [coords, setCoords] = useState({
        top: 0,
        left: 0
    });

    const timeoutRef = useRef(null);

    const updateCoords = (target) => {
        const rect = target.getBoundingClientRect();
        let top;
        let left;

        switch (position) {
            case "bottom":
                top = rect.bottom;
                left = rect.left + rect.width / 2;
                break;

            case "left":
                top = rect.top + rect.height / 2;
                left = rect.left;
                break;

            case "right":
                top = rect.top + rect.height / 2;
                left = rect.right;
                break;

            case "top":
            default:
                top = rect.top;
                left = rect.left + rect.width / 2;
                break;
        }

        setCoords({ top, left });
    };

    const handleShow = (event) => {
        clearTimeout(timeoutRef.current);
        updateCoords(event.currentTarget);

        timeoutRef.current = setTimeout(() => {
            setShow(true);
        }, delay);
    };

    const handleHide = () => {
        clearTimeout(timeoutRef.current);
        if (!pinned) {
            setShow(false);
        }
    };

    const handleClick = (event) => {
        if (!clickable) {
            return;
        }

        clearTimeout(timeoutRef.current);
        if (pinned) {
            setPinned(false);
            setShow(false);
            return;
        }

        updateCoords(event.currentTarget);
        setPinned(true);
        setShow(true);
    };

    return (
        <>
            <div
                className="tooltip-wrapper"
                onMouseEnter={handleShow}
                onMouseLeave={handleHide}
                onClick={handleClick}
                onKeyDown={event => {
                    if (clickable && event.key === "Escape") {
                        setPinned(false);
                        setShow(false);
                    }
                }}
            >
                {children}
            </div>

            {show &&
                createPortal(
                    <div
                        className={`tooltip-box tooltip-${position} show ${className}`}
                        style={{
                            top: coords.top,
                            left: coords.left
                        }}
                    >
                        {text}
                    </div>,
                    document.body
                )}
        </>
    );
}