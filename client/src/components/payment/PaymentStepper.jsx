import { Check } from 'lucide-react';

const steps = [
  { id: 1, label: 'Plan' },
  { id: 2, label: 'Method' },
  { id: 3, label: 'Details' },
  { id: 4, label: 'Processing' },
  { id: 5, label: 'Complete' },
];

const PaymentStepper = ({ currentStep }) => {
  return (
    <div className="w-full max-w-2xl mx-auto mb-10">
      <div className="flex items-center justify-between relative">
        {/* Connection line */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-dark-400 z-0"></div>
        <div 
          className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-primary to-secondary z-0 transition-all duration-700 ease-out"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        ></div>

        {steps.map((step) => {
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;
          const isPending = currentStep < step.id;

          return (
            <div key={step.id} className="flex flex-col items-center relative z-10">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black border-2 transition-all duration-500 ${
                  isCompleted
                    ? 'bg-gradient-to-br from-primary to-secondary border-primary/50 text-white shadow-neon scale-100'
                    : isActive
                      ? 'bg-dark-200 border-primary text-primary shadow-neon animate-pulse scale-110'
                      : 'bg-dark-300 border-dark-400 text-light-200 scale-90'
                }`}
              >
                {isCompleted ? <Check size={18} strokeWidth={3} /> : step.id}
              </div>
              <span
                className={`mt-2 text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
                  isCompleted ? 'text-primary' : isActive ? 'text-white' : 'text-light-200/50'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PaymentStepper;
