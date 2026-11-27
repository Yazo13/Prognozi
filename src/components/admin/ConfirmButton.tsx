"use client";

/** submit ღილაკი დადასტურებით (წაშლისთვის) */
export function ConfirmButton({ children, message = "ნამდვილად წავშალო?", className = "btn danger sm" }: { children: React.ReactNode; message?: string; className?: string }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
