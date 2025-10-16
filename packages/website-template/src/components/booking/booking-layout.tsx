/**
 * Reusable Booking Layout
 * Provides the two-column card layout used across booking flows
 */

interface BookingLayoutProps {
  title: string;
  subtitle: string;
  leftColumn: React.ReactNode;
  rightColumn: React.ReactNode;
  footer?: React.ReactNode;
  singleColumn?: boolean; // For confirmation screens
}

export function BookingLayout({
  title,
  subtitle,
  leftColumn,
  rightColumn,
  footer,
  singleColumn = false,
}: BookingLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAFAF9] to-[#F5F5F4]">
      <main className="container mx-auto px-4 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1A2332] mb-2">{title}</h1>
          <p className="text-base sm:text-lg text-[#2D3E50]">{subtitle}</p>
        </div>

        {/* Main content */}
        <div className="max-w-6xl mx-auto">
          {singleColumn ? (
            <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8 border border-[#E7E5E4]">
              {leftColumn}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left column */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] lg:h-[600px] lg:overflow-y-auto">
                {leftColumn}
              </div>

              {/* Right column - Fixed height with internal scrolling */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-[#E7E5E4] lg:h-[600px] flex flex-col">
                {rightColumn}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {footer && (
          <div className="text-center mt-12 text-sm text-[#2D3E50]">
            {footer}
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Empty state for right column when no date/time selected
 */
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex items-center justify-center h-full text-center">
      <div className="space-y-3">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF8C61]/10">
          {icon}
        </div>
        <div>
          <p className="text-[#1A2332] font-medium mb-1">{title}</p>
          <p className="text-sm text-[#2D3E50]">{description}</p>
        </div>
      </div>
    </div>
  );
}

