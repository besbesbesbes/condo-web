import React from "react";
import AnimatedSection from "./AnimatedSection";

function ModalAddWorkout() {
  return (
    <AnimatedSection
      index={0}
      className="w-[320px] h-auto bg-surface shadow-xl convex fixed left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col gap-2 pb-4 pt-6 items-center text-lg text-text z-[50]"
    >
      ModalAddWorkout
    </AnimatedSection>
  );
}

export default ModalAddWorkout;
