import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import AnimatedSection from "../components/AnimatedSection";
import { CarIcon, FullGasIcon, NewIcon, ToTopIcon } from "../icons/menuIcon";
import ModelSelectCar from "../components/ModalSelectCar";
import useUserStore from "../stores/user-store";
import { getCarApi, getFuelRecordApi } from "../apis/car-api";
import useMainStore from "../stores/main-store";
import { useTranslation } from "react-i18next";

function Car() {
  const { t, i18n } = useTranslation();
  const token = useUserStore((state) => state.token);
  const [cars, setCars] = useState([]);
  const [selectedCar, setSelectedCar] = useState({});
  const setIsLoad = useMainStore((state) => state.setIsLoad);
  const [fuelRecords, setFuelRecords] = useState([]);
  const [showToTop, setShowToTop] = useState(false);

  const getCar = async (focusCarId) => {
    setIsLoad(true);
    try {
      const result = await getCarApi(token);
      const fetched = result?.data?.cars || [];
      setCars(fetched);
      // If focusCarId provided, prefer that car as selected
      let selected = null;
      if (focusCarId) {
        selected = fetched.find((c) => Number(c.carId) === Number(focusCarId));
      }

      // pick the main car if present (support ismain or isMain), otherwise use first
      if (!selected) {
        selected = fetched.find((c) => c.ismain === true || c.isMain === true);
      }
      if (!selected && fetched.length > 0) selected = fetched[0];

      setSelectedCar(selected || {});
      console.log(fetched);
    } catch (err) {
      console.log(err?.response?.data?.msg || err.message);
    } finally {
      setIsLoad(false);
    }
  };

  const getFuelRecord = async () => {
    setIsLoad(true);
    try {
      if (!selectedCar || !selectedCar.carId) {
        setFuelRecords([]);
        return;
      }

      const body = { carId: selectedCar.carId };
      const result = await getFuelRecordApi(token, body);
      const records = result?.data?.records || [];
      setFuelRecords(records);
      console.log(result?.data?.records);
    } catch (err) {
      console.log(err?.response?.data?.msg || err.message);
    } finally {
      setIsLoad(false);
    }
  };

  const fuelTypeColors = {
    GASOHOL_91: "#F59E0B",
    GASOHOL_95: "#F97316",
    GASOHOL_E20: "#3B82F6",
    GASOHOL_E85: "#10B981",
    BENZINE_95: "#EF4444",
    DIESEL: "#6366F1",
    DIESEL_B7: "#0891B2",
    DIESEL_B10: "#8B5CF6",
    DIESEL_B20: "#DB2777",
  };

  const getFuelTypeColor = (type) => fuelTypeColors[type] || "#9CA3AF";

  useEffect(() => {
    getFuelRecord();
  }, [selectedCar]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      if (scrollY > 50) setShowToTop(true);
      else setShowToTop(false);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const hdlScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setShowToTop(false);
  };

  useEffect(() => {
    if (token) getCar();
  }, []);

  return (
    <div className="w-screen bg-app overflow-y-auto flex flex-col gap-2 items-center relative mb-[75px] mt-[50px] pb-12">
      {/* header */}
      <Header />
      {/* selected car */}
      <div
        className="w-9/11 h-[32px] flex items-center justify-center mt-5 concave bg-surface px-3 gap-1"
        onClick={(e) => {
          e.stopPropagation();
          document.getElementById("select_car_modal").showModal();
        }}
      >
        <span className="font-bold">{selectedCar?.carName || "No Car"}</span>-
        <span>{selectedCar?.carBrand || ""}</span>-
        <span>{selectedCar?.carPlate || ""}</span>
      </div>
      {/* fuel record area */}
      <div className="w-9/11 pl-2 font-bold">{t("history")}</div>
      <div className="w-10/11 flex flex-col items-center justify-center gap-3">
        {fuelRecords.map((el, idx) => {
          const dt = el?.dateTime ? new Date(el.dateTime) : null;
          const locale = i18n?.language || undefined;
          const date = dt
            ? `${dt.getDate()}-${dt.toLocaleString(locale, { month: "short" })}`
            : "-";
          const year = dt
            ? new Intl.DateTimeFormat(locale, { year: "numeric" }).format(dt)
            : "-";
          const time = dt
            ? new Intl.DateTimeFormat(locale, {
                hour: "numeric",
                minute: "2-digit",
                hour12: false,
              }).format(dt)
            : "-";

          const odoFormatted =
            el?.odo != null
              ? new Intl.NumberFormat(locale, {
                  maximumFractionDigits: 0,
                }).format(el.odo)
              : "-";

          const priceVal = el?.price ?? null;
          const priceFormatted =
            priceVal != null
              ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(priceVal))
              : "-";

          const priceLitreVal = el?.priceLitre ?? el?.price_litre ?? null;
          const priceLitreFormatted =
            priceLitreVal != null
              ? new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(priceLitreVal))
              : "-";

          const litreVal = el?.litre ?? null;
          const litreFormatted =
            litreVal != null
              ? new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(litreVal))
              : "-";

  

          return (
            <div
              key={el?.fuelRecordId || idx}
              className="w-full convex bg-surface flex justify-between py-2"
            >
              {/* date time area*/}
              <div className="w-1/4  border-r  border-black/20">
                <div className="flex flex-col text-sm items-center ">
                  <div>{date}</div>
                  <div>{year}</div>
                  <div>{time}</div>
                </div>
              </div>
              {/* brand and type area */}
              <div className="w-1/4 flex border-r border-black/20 justify-center items-center">
                <div className="flex flex-col text-sm items-center gap-2">
                  <div className="font-bold">{el?.brand}</div>
                  <div
                    className="text-[10px] convex px-2 text-white rounded"
                    style={{ backgroundColor: getFuelTypeColor(el?.fuelType) }}
                  >
                    {el?.fuelType}
                  </div>
                </div>
              </div>
              {/* isfull and odo area */}
              <div className="w-1/4 flex border-r border-black/20 justify-center items-center">
                <div className="flex flex-col text-sm items-center gap-2">
                  <div className="font-bold">
                    {el?.isFull ? (
                      <FullGasIcon className="w-[20px] h-[20px] text-primary" />
                    ) : (
                      <div className="w-[8px] h-[20px] overflow-hidden">
                        <FullGasIcon className="w-[20px] h-[20px] text-accent shrink-0" />
                      </div>
                    )}
                  </div>
                  <div className="text-[14px]">{odoFormatted}</div>
                </div>
              </div>
              {/* price area */}
              <div className="w-1/4  ">
                <div className="flex flex-col text-sm items-center ">
                  <div className="font-bold">{priceFormatted}</div>
                  <div className="text-[12px] text-gray-400">{priceLitreFormatted}</div>
                  <div className="text-[12px] text-gray-400">{litreFormatted}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* modal select car */}
      <dialog id="select_car_modal" className="modal">
        <ModelSelectCar
          cars={cars}
          onSelect={(car) => {
            setSelectedCar(car || {});
          }}
          onSaved={async (saved) => {
            // refresh list and focus when a new car was added
            if (saved && saved.mode === "add") {
              const newCarPayload = saved?.data?.data || saved?.data || null;
              const newCarId = newCarPayload?.carId;
              await getCar(newCarId);
            } else {
              await getCar();
            }
          }}
        />
      </dialog>
      {showToTop && (
        <AnimatedSection
          className="w-[44px] h-[44px] fixed bottom-18 right-4 my-2 bg-primary convex-full text-text-reverse flex justify-center items-center"
          onClick={hdlScrollToTop}
        >
          <ToTopIcon className="w-[32px] h-[32px]" />
        </AnimatedSection>
      )}
    </div>
  );
}

export default Car;
