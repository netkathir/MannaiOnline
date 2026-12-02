/**
 * Sign-in stage backdrop. Decorative only — the form sits in front.
 * Soft aurora + mesh in the brand teal and orange.
 */
export function AuthAtmosphere() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="auth-void absolute inset-0" />
      <div className="auth-aurora auth-aurora-a absolute -top-1/4 -left-1/5 h-[80%] w-[70%]" />
      <div className="auth-aurora auth-aurora-b absolute -top-1/5 -right-1/4 h-[75%] w-[65%]" />
      <div className="auth-aurora auth-aurora-c absolute -bottom-1/4 left-[10%] h-[70%] w-[80%]" />

      <div className="auth-orb auth-orb-a absolute -top-24 -left-16 h-[28rem] w-[32rem] rounded-full" />
      <div className="auth-orb auth-orb-b auth-orb-delay-1 absolute top-[6%] -right-20 h-[24rem] w-[28rem] rounded-full" />
      <div className="auth-orb auth-orb-c auth-orb-delay-2 absolute -bottom-28 left-[18%] h-[26rem] w-[34rem] rounded-full" />
      <div className="auth-orb auth-orb-d auth-orb-delay-3 absolute top-[40%] left-[38%] h-64 w-[30rem] rounded-full" />

      <div className="absolute top-1/2 left-1/2 size-[22rem] -translate-x-1/2 -translate-y-1/2 sm:size-[28rem]">
        <div className="auth-signal-ring absolute inset-0" />
        <div className="auth-signal-ring auth-signal-ring-2 absolute inset-[12%]" />
        <div className="auth-signal-ring auth-signal-ring-3 absolute inset-[24%]" />
      </div>

      <div className="auth-sheen absolute inset-0" />
      <div className="auth-mesh absolute inset-0" />
    </div>
  );
}
