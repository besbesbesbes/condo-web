import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { CarIcon, CloseIcon, EditIcon } from "../icons/menuIcon";
import ModalEditCar from "./ModalEditCar";
import AnimatedSection from "../components/AnimatedSection";

function ModalSelectCar({ cars, onSelect, onSaved }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState("add");
  const [editCar, setEditCar] = useState(null);
  const [editOpenKey, setEditOpenKey] = useState(0);

  return (
    <AnimatedSection
      index={0}
      className="w-10/11 h-auto bg-app shadow-xl concave fixed left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col gap-3 pb-4 pt-6 items-center text-lg"
    >
      <AnimatedSection index={1} className="flex gap-1 items-center">
        <CarIcon className="w-[20px] h-[20px]" />
        <p className="">{t("selectCar")}</p>
      </AnimatedSection>
      <div
        className="w-full h-[300px] flex flex-col overflow-auto p-4 items-center gap-4 rounded-xl"
        id="main-box"
        tabIndex={-1}
      >
        {/* select car area */}
        {cars.map((el, idx) => (
          <AnimatedSection
            index={2}
            delay={idx * 32}
            key={idx}
            className="w-full flex justify-between gap-2 items-center relative"
          >
            <div
              className="w-full h-[30px] convex pl-8 text-base flex items-center justify-center gap-1"
              onClick={(e) => {
                e.stopPropagation();
                if (onSelect) onSelect(el);
                // close dialog
                const dlg = e.target.closest("dialog");
                if (dlg) dlg.close();
              }}
            >
              <span className="font-bold">{el?.carName}</span>
              <span className="">{el?.carBrand}</span>
              <span className="">{el?.carPlate}</span>
            </div>
            {/* edit button */}
            <div
              className="w-[30px] h-[30px] convex flex-none flex justify-center items-center bg-primary test-test-reverse"
              onClick={(e) => {
                e.stopPropagation();
                setMode("edit");
                setEditCar(el);
                setEditOpenKey((k) => k + 1);
                const dlg = document.getElementById("edit_car_modal");
                if (dlg) dlg.showModal();
              }}
            >
              <EditIcon className="w-[20px] h-[20px]" />
            </div>
            {/* main car */}
            {el?.isMain && (
              <div className="w-[24px] h-[24px] convex bg-accent flex-none flex justify-center items-center font-bold text-sm absolute left-1">
                M
              </div>
            )}
          </AnimatedSection>
        ))}
      </div>

      {/* add button */}
      <AnimatedSection
        index={4}
        className="btn convex bg-primary text-text-reverse w-2/6"
        onClick={(e) => {
          e.stopPropagation();
          setMode("add");
          setEditCar(null);
          setEditOpenKey((k) => k + 1);
          const dlg = document.getElementById("edit_car_modal");
          if (dlg) dlg.showModal();
        }}
      >
        {t("add")}
      </AnimatedSection>

      {/* close button */}
      <AnimatedSection
        index={1}
        className="w-[30px] h-[30px] convex-full flex justify-center items-center py-1 mt-2 absolute top-0 right-0 -translate-x-2 text-text-reverse bg-accent"
        onClick={(e) => {
          e.target.closest("dialog").close();
        }}
      >
        <CloseIcon className="p-1" />
      </AnimatedSection>
      {/* modal edit car */}
      <dialog id="edit_car_modal" className="modal">
        <ModalEditCar
          key={editOpenKey}
          mode={mode}
          initialCar={editCar}
          openKey={editOpenKey}
          onSaved={(saved) => {
            const dlg = document.getElementById("edit_car_modal");
            if (dlg) dlg.close();
            // if saved from add, also close the select modal
            if (saved && saved.mode === "add") {
              const selectDlg = document.getElementById("select_car_modal");
              if (selectDlg) selectDlg.close();
            }
            if (onSaved) onSaved(saved);
          }}
        />
      </dialog>
    </AnimatedSection>
  );
}

export default ModalSelectCar;
