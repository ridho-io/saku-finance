import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  isPermissionError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    isPermissionError: false,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    const msg = error?.message ?? '';
    const isPermissionError =
      msg.includes('insufficient permissions') || msg.includes('PERMISSION_DENIED');
    return { hasError: true, isPermissionError };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Saku UI Error Boundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#0E1109] p-6 text-white">
        <div className="w-full max-w-sm rounded-[28px] border border-white/10 bg-[#171A12] p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F26D6D]/15 text-[#F26D6D]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-lg font-extrabold tracking-tight">
            {this.state.isPermissionError
              ? 'Sinkronisasi akun perlu dimuat ulang'
              : 'Ada kendala tampilan sementara'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-white/65">
            {this.state.isPermissionError
              ? 'Sesi akun atau izin data cloud tidak sinkron. Muat ulang Saku untuk melanjutkan.'
              : 'Data lokalmu tetap aman tersimpan di perangkat. Ketuk tombol di bawah untuk memuat ulang.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-saku-lime px-5 text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Muat Ulang Saku</span>
          </button>
        </div>
      </div>
    );
  }
}
