import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import useMainStore from "../stores/main-store";
import { useTranslation } from "react-i18next";
import useUserStore from "../stores/user-store";
import { getWorkout } from "../apis/workout-api";
import { NewIcon, ToTopIcon } from "../icons/menuIcon";
import AnimatedSection from "../components/AnimatedSection";

const formatDuration = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const totalMinutes = Math.floor(totalSeconds / 60);

  return `${hours}:${String(minutes).padStart(2, "0")}:${String(
    seconds,
  ).padStart(2, "0")} (${totalMinutes} min)`;
};

function Workout() {
  const setCurMenu = useMainStore((state) => state.setCurMenu);
  const { t, i18n } = useTranslation();
  const token = useUserStore((state) => state.token);
  const setIsLoad = useMainStore((state) => state.setIsLoad);
  const [showToTop, setShowToTop] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [workoutsRaw, setWorkoutRaw] = useState([]);

  const hdlGetWorkout = async () => {
    setIsLoad(true);
    try {
      const result = await getWorkout(token);
      console.log(result);
      setWorkoutRaw(result?.data?.workouts);
    } catch (err) {
      const msg = err?.response?.data?.msg || err.message;
      console.log(msg);
    } finally {
      setIsLoad(false);
    }
  };

  const hdlScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setShowToTop(false);
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;

      if (scrollY > 50) {
        setShowToTop(true);
      } else {
        setShowToTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    // filter condition
    setWorkouts(workoutsRaw);
  }, [workoutsRaw]);

  useEffect(() => {
    setCurMenu("workout");
    hdlGetWorkout();
  }, []);

  return (
    <div className="w-screen bg-app overflow-y-auto flex flex-col gap-2 items-center relative mb-[75px] mt-[50px] pb-12">
      {/* header */}
      <Header />
      {/* main */}
      <div className="w-full flex flex-col items-center justify-between mt-3 gap-3 ">
        {/* workout list */}
        {workouts.map((el, idx) => {
          const locale = i18n.language.startsWith("th") ? "th-TH" : "en-US";
          const planDate = new Date(el?.planDate);
          return (
            <AnimatedSection
              key={el?.workoutId}
              index={1}
              delay={idx > 10 ? 0 : idx * 32 * 1}
              className="w-11/12 convex bg-surface p-2 flex gap-2 justify-between"
            >
              {/* left */}
              <div className="w-[60px] flex flex-col gap-1 items-center">
                {/* time */}
                <div className="w-9/11 flex flex-col gap-1 items-center">
                  <div className="w-full text-[14px] font-bold border-b text-center">
                    {planDate.toLocaleDateString(locale, {
                      weekday: locale === "th-TH" ? "narrow" : "short",
                    })}{" "}
                    {planDate.getDate()}
                  </div>
                  <div className="text-xs text-center">
                    {planDate.toLocaleDateString(locale, {
                      month: "short",
                    })}
                    -{String(planDate.getFullYear()).slice(-2)}
                  </div>
                </div>
                {/* status */}
                <div className="convex px-2 text-xs bg-tag text-text-reverse flex justify-center items-center">
                  {el?.status?.charAt(0).toUpperCase() +
                    el?.status?.slice(1).toLowerCase()}
                </div>
              </div>
              {/* right */}
              <div className="flex-1 flex flex-col justify-between">
                <div className="flex justify-between text-lg ">
                  <div>RUN</div>
                  <div>8.5</div>
                </div>
                <div className="flex justify-between">
                  <div className="font-bold">
                    {el?.workoutSubType?.workoutSubTypeName}
                  </div>
                  {el?.durationSec && (
                    <div>{formatDuration(el?.durationSec)}</div>
                  )}
                </div>
                <div className="text-xs font-bold">{el?.detail}</div>
                <div className="text-xs italic">{el?.remark}</div>
              </div>
            </AnimatedSection>
          );
        })}
      </div>
      {/* add button */}
      <AnimatedSection
        index={3}
        className="w-[150px] h-[30px] fixed bottom-18 my-2 btn btn-primary text-text-reverse"
        onClick={(e) => {
          e.stopPropagation();
          document.getElementById("add_memo_modal").showModal();
        }}
      >
        <div className="flex gap-1 items-center">
          <NewIcon className="w-[20px] h-[20px]" />
          {t("add")}
        </div>
      </AnimatedSection>
      {/* to top */}
      {showToTop && (
        <AnimatedSection
          className="w-[44px] h-[44px] fixed bottom-18 right-4 my-2 bg-primary convex-full text-text-reverse flex justify-center items-center"
          onClick={hdlScrollToTop}
        >
          <ToTopIcon className="w-[32px] h-[32px]" />
        </AnimatedSection>
      )}

      {/* footer */}
      {/* <Footer /> */}
    </div>
  );
}

export default Workout;
