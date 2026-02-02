type CardVisualProps = {
  label: string;
};

export const CardVisual = ({ label }: CardVisualProps) => {
  return (
    <div className="relative h-16 w-28 overflow-hidden rounded-2xl border border-default-200 bg-gradient-to-br from-default-50 via-content1 to-default-100">
      <div className="absolute right-3 top-3 h-6 w-6 rounded-full bg-default-200/80" />
      <div className="absolute left-3 top-3 h-3 w-10 rounded-full bg-default-200/80" />
      <div className="absolute bottom-3 left-3 text-[10px] font-semibold text-default-500">
        {label}
      </div>
      <div className="absolute bottom-3 right-3 text-[10px] text-default-400">
        •••• 4092
      </div>
    </div>
  );
};
