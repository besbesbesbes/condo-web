import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CarIcon, CloseIcon } from "../icons/menuIcon";
import { addCarApi, deleteCarApi, editCarApi } from "../apis/car-api";
import useUserStore from "../stores/user-store";
import useMainStore from "../stores/main-store";
import AnimatedSection from "../components/AnimatedSection";

function DeleteButton({ onDelete }) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);

  return (
    <button
      className={`btn convex ${confirm ? "w-1/2" : "w-1/3"} bg-accent text-text-reverse `}
      onClick={() => {
        if (!confirm) {
          setConfirm(true);
          // reset confirm after 3s
          setTimeout(() => setConfirm(false), 3000);
          return;
        }
        onDelete();
      }}
    >
      {confirm ? t("confirmDelete") : t("delete")}
    </button>
  );
}

function ModalEditCar({ mode = "add", initialCar = null, onSaved, openKey }) {
  const { t } = useTranslation();
  const token = useUserStore((state) => state.token);
  const setIsLoad = useMainStore((state) => state.setIsLoad);
  const isLoad = useMainStore((state) => state.isLoad);
  const [input, setInput] = useState({
    carName: "",
    carBrand: "",
    carPlate: "",
    isMain: false,
  });
  const [showError, setShowError] = useState(false);
  const errorTimerRef = useRef(null);

  useEffect(() => {
    if (mode === "edit" && initialCar) {
      setInput({
        carName: initialCar.carName || "",
        carBrand: initialCar.carBrand || "",
        carPlate: initialCar.carPlate || "",
        isMain: !!initialCar.isMain,
      });
    } else {
      setInput({ carName: "", carBrand: "", carPlate: "" });
    }
  }, [mode, initialCar, openKey]);

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
        errorTimerRef.current = null;
      }
    };
  }, []);

  const addCar = async () => {
    setIsLoad(true);
    // front-end validation -> show inline error for 3s
    if (!input.carName || !String(input.carName).trim()) {
      setShowError(true);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      errorTimerRef.current = setTimeout(() => {
        setShowError(false);
        errorTimerRef.current = null;
      }, 3000);
      return;
    }

    try {
      const result = await addCarApi(token, input);
      if (onSaved) onSaved({ data: result?.data || null, mode: "add" });
    } catch (err) {
      console.log(err?.response?.data?.msg || err.message);
    } finally {
      setIsLoad(false);
    }
  };

  const editCar = async () => {
    setIsLoad(true);
    // front-end validation -> show inline error for 3s
    if (!input.carName || !String(input.carName).trim()) {
      setShowError(true);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      errorTimerRef.current = setTimeout(() => {
        setShowError(false);
        errorTimerRef.current = null;
      }, 3000);
      return;
    }

    try {
      const body = { ...input };
      if (initialCar && initialCar.carId) body.carId = initialCar.carId;
      const result = await editCarApi(token, body);
      if (onSaved) onSaved({ data: result?.data || null, mode: "edit" });
    } catch (err) {
      console.log(err?.response?.data?.msg || err.message);
    } finally {
      setIsLoad(false);
    }
  };

  const deleteCar = async () => {
    setIsLoad(true);
    if (!initialCar || !initialCar.carId) return;

    try {
      const body = { carId: initialCar.carId };
      const result = await deleteCarApi(token, body);
      if (onSaved) onSaved({ data: result?.data || null, mode: "delete" });
    } catch (err) {
      console.log(err?.response?.data?.msg || err.message);
    } finally {
      setIsLoad(false);
    }
  };

  return (
    <AnimatedSection
      index={0}
      className="w-[300px] h-auto bg-app shadow-xl concave fixed left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col gap-3 pb-4 pt-6 items-center text-lg"
    >
      <AnimatedSection index={1} className="flex gap-1 items-center">
        <CarIcon className="w-[20px] h-[20px]" />
        {/* label */}
        <p className="">{mode === "add" ? t("addCar") : t("editCar")}</p>
      </AnimatedSection>
      {/* input area */}
      <AnimatedSection
        index={2}
        className="w-full flex flex-col items-center gap-4"
      >
        {/* car name */}
        <input
          className="w-8/11 h-[30px] concave pl-3"
          placeholder={t("carName") || "Car name"}
          value={input.carName}
          onChange={(e) => setInput({ ...input, carName: e.target.value })}
        />
        {/* err text (hidden by default) */}
        {showError && <p className="text-red-500">{t("carNameIsRequire")}</p>}
        {/* car brand */}
        <input
          className="w-8/11 h-[30px] concave pl-3"
          placeholder={t("carBrand") || "Brand"}
          value={input.carBrand}
          onChange={(e) => setInput({ ...input, carBrand: e.target.value })}
        />
        {/* car plate */}
        <input
          className="w-8/11 h-[30px] concave pl-3"
          placeholder={t("carPlate") || "Plate"}
          value={input.carPlate}
          onChange={(e) => setInput({ ...input, carPlate: e.target.value })}
        />
        {/* is main */}
        <AnimatedSection
          index={3}
          className="w-8/11 flex items-center justify-between mt-1"
        >
          <div className="flex gap-1 items-center">
            <p>{t("mainCar")}</p>
          </div>
          {/* toggle main car */}
          <input
            type="checkbox"
            className="w-[20px] h-[20px] mr-1"
            checked={input?.isMain}
            onChange={(e) =>
              setInput((prev) => ({
                ...prev,
                isMain: e.target.checked,
              }))
            }
          />
        </AnimatedSection>
        <AnimatedSection index={4} className="w-full flex justify-center gap-2">
          {/* submit button */}
          <button
            className="btn convex bg-primary text-text-reverse w-2/6"
            onClick={() => {
              if (mode === "add") addCar();
              else editCar();
            }}
          >
            {mode === "add" ? t("add") : t("confirm")}
          </button>
          {/* delete car button (only in edit mode) */}
          {mode === "edit" && <DeleteButton onDelete={deleteCar} />}
        </AnimatedSection>
      </AnimatedSection>
      {/* close button */}
      <button
        className="w-[30px] h-[30px] convex-full flex justify-center items-center py-1 mt-2 absolute top-0 right-0 -translate-x-2 text-text-reverse bg-accent"
        onClick={(e) => {
          e.target.closest("dialog").close();
        }}
      >
        <CloseIcon className="p-1" />
      </button>
    </AnimatedSection>
  );
}

export default ModalEditCar;
