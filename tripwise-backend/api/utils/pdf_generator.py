from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from io import BytesIO
import textwrap
from datetime import datetime

def generate_itinerary_pdf(itinerary_data):
    """
    Improved PDF generator:
    - wraps long text
    - paginates
    - includes hotel details and emergency info
    - prints weather, cost, rating, description for activities
    """

    def draw_header(c, title, page_width, page_height):
        c.setFont("Helvetica-Bold", 14)
        c.drawString(50, page_height - 40, title)
        c.setFont("Helvetica", 9)
        generated_at = itinerary_data.get("generated_at") or datetime.now().isoformat()
        c.drawRightString(page_width - 50, page_height - 35, f"Generated: {generated_at}")

    def draw_footer(c, page_num, page_width):
        c.setFont("Helvetica", 8)
        c.drawCentredString(page_width / 2, 30, f"Page {page_num}")

    def wrapped_lines(text, width=90):
        if text is None:
            return []
        # normalize and split long strings into wrapped lines (width is chars)
        text = str(text)
        lines = []
        for paragraph in text.split("\n"):
            wrapped = textwrap.wrap(paragraph, width=width) or [""]
            lines.extend(wrapped)
        return lines

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter

    left_margin = 50
    right_margin = 50
    usable_width = width - left_margin - right_margin
    line_spacing = 14
    x = left_margin
    y = height - 70

    page_num = 1
    draw_header(pdf, "TripWise AI - Travel Itinerary", width, height)

    # Helper to check page space and add new page with header/footer
    def ensure_space(lines_needed=1):
        nonlocal y, page_num
        if y - (lines_needed * line_spacing) < 60:
            draw_footer(pdf, page_num, width)
            pdf.showPage()
            page_num += 1
            draw_header(pdf, "TripWise AI - Travel Itinerary", width, height)
            y = height - 70

    # Summary block
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(x, y, "Trip Summary")
    y -= line_spacing
    pdf.setFont("Helvetica", 10)

    summary = itinerary_data.get("summary", {}) or {}
    summary_lines = [
        f"Destination: {summary.get('destination','')}",
        f"Origin: {summary.get('origin','')}",
        f"Start Date: {summary.get('start_date','')}",
        f"End Date: {summary.get('end_date','')}",
        f"Total Days: {summary.get('total_days','')}",
        f"Proposed Budget: Rs.{summary.get('proposed_budget','')}",
        f"Predicted Budget: Rs.{summary.get('predicted_budget','')}",
        f"Actual Cost: Rs.{summary.get('actual_cost','')}",
        f"Hidden Gems: {summary.get('hidden_gems_count',0)}",
        f"Total Attractions: {summary.get('total_attractions',0)}",
    ]

    for s in summary_lines:
        ensure_space(1)
        pdf.drawString(x, y, s)
        y -= line_spacing

    y -= line_spacing / 2

    # Hotel details (if present)
    hotel = itinerary_data.get("hotel_details")
    if hotel:
        ensure_space(1)
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x, y, "Hotel")
        y -= line_spacing
        pdf.setFont("Helvetica", 10)
        hotel_lines = [
            f"Name: {hotel.get('name','')}",
            f"Rating: {hotel.get('rating', '')}",
            f"Cost per night: Rs.{hotel.get('cost_per_night', '')}",
            f"Total nights: {hotel.get('total_nights','')}",
            f"Total hotel cost: Rs.{hotel.get('total_cost','')}",
        ]
        for hl in hotel_lines:
            ensure_space(1)
            pdf.drawString(x, y, hl)
            y -= line_spacing

        # print hotel address/location (wrap)
        loc = hotel.get('location', {}) or {}
        loc_text = f"Location: {loc.get('lat','')}, {loc.get('lng','')}"
        for ln in wrapped_lines(loc_text, width=80):
            ensure_space(1)
            pdf.drawString(x, y, ln)
            y -= line_spacing

        y -= line_spacing / 2

    # Emergency info (if present)
    emergency = itinerary_data.get("emergency") or {}
    if emergency:
        ensure_space(1)
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x, y, "Emergency & Nearby Services")
        y -= line_spacing
        pdf.setFont("Helvetica", 10)

        # If emergency is a dict containing categories -> iterate
        if isinstance(emergency, dict):
            if not emergency:
                ensure_space(1)
                pdf.drawString(x, y, "No emergency points found.")
                y -= line_spacing
            else:
                for k, v in emergency.items():
                    # k could be 'hospitals' => v is likely a list
                    heading = f"{k.title()}:"
                    ensure_space(1)
                    pdf.drawString(x, y, heading)
                    y -= line_spacing
                    if isinstance(v, list):
                        for item in v:
                            # item may be dict or string
                            if isinstance(item, dict):
                                text = item.get('name') or item.get('type') or str(item)
                                loc = item.get('location') or {}
                                loc_text = f"{text} - {loc.get('lat','')},{loc.get('lng','')}"
                                for ln in wrapped_lines(loc_text, width=80):
                                    ensure_space(1)
                                    pdf.drawString(x + 12, y, ln)
                                    y -= line_spacing
                            else:
                                for ln in wrapped_lines(str(item), width=80):
                                    ensure_space(1)
                                    pdf.drawString(x + 12, y, ln)
                                    y -= line_spacing
                    else:
                        for ln in wrapped_lines(str(v), width=80):
                            ensure_space(1)
                            pdf.drawString(x + 12, y, ln)
                            y -= line_spacing
        else:
            # fallback: print emergency as string/list
            for ln in wrapped_lines(str(emergency), width=80):
                ensure_space(1)
                pdf.drawString(x, y, ln)
                y -= line_spacing

        y -= line_spacing / 2

    # Day-wise itinerary
    day_wise = itinerary_data.get("day_wise_itinerary", {}) or {}
    pdf.setFont("Helvetica-Bold", 12)
    ensure_space(1)
    pdf.drawString(x, y, "Day-wise Itinerary")
    y -= line_spacing

    pdf.setFont("Helvetica", 10)

    for day_key in sorted(day_wise.keys(), key=lambda d: int(d.split()[-1]) if d.split() and d.split()[-1].isdigit() else d):
        activities = day_wise.get(day_key, [])
        ensure_space(1)
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(x, y, day_key)
        y -= line_spacing
        pdf.setFont("Helvetica", 10)

        if not activities:
            ensure_space(1)
            pdf.drawString(x + 8, y, "No activities scheduled.")
            y -= line_spacing
            continue

        for act in activities:
            # Primary line: time - activity name (duration)
            time_str = act.get("time", "")
            name = act.get("activity", "")
            dur = act.get("duration_hours")
            dur_text = f" ({dur} hr)" if dur is not None else ""
            primary_line = f"{time_str} - {name}{dur_text}"
            for ln in wrapped_lines(primary_line, width=80):
                ensure_space(1)
                pdf.drawString(x + 8, y, ln)
                y -= line_spacing

            # Secondary details (type, cost, rating)
            details = []
            typ = act.get("type")
            if typ:
                details.append(f"Type: {typ}")
            cost = act.get("cost")
            if cost is not None:
                details.append(f"Cost: Rs.{cost}")
            rating = act.get("rating")
            if rating is not None:
                details.append(f"Rating: {rating}")
            if details:
                detail_line = " | ".join(details)
                for ln in wrapped_lines(detail_line, width=90):
                    ensure_space(1)
                    pdf.drawString(x + 18, y, ln)
                    y -= line_spacing

            # Weather information (if any)
            w = act.get("weather")
            if w:
                # try to extract readable weather text
                weather_text = ""
                if isinstance(w, dict):
                    if w.get("condition"):
                        weather_text = w.get("condition")
                    elif w.get("description"):
                        weather_text = w.get("description")
                    else:
                        # fallback: show some keys
                        small = []
                        for k in ("temp", "temperature", "wind_speed", "wind"):
                            if k in w:
                                small.append(f"{k}: {w.get(k)}")
                        weather_text = ", ".join(small) or str(w)
                else:
                    weather_text = str(w)
                for ln in wrapped_lines(f"Weather: {weather_text}", width=90):
                    ensure_space(1)
                    pdf.drawString(x + 18, y, ln)
                    y -= line_spacing

            # Description / notes
            desc = act.get("description") or act.get("note")
            if desc:
                for ln in wrapped_lines(f"Note: {desc}", width=100):
                    ensure_space(1)
                    pdf.drawString(x + 18, y, ln)
                    y -= line_spacing

            # add small gap after each activity
            y -= line_spacing / 2

        # gap between days
        y -= line_spacing / 2

    # Final cost breakdown (if present)
    cost_breakdown = itinerary_data.get("cost_breakdown", {}) or {}
    if cost_breakdown:
        ensure_space(1)
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x, y, "Cost Breakdown")
        y -= line_spacing
        pdf.setFont("Helvetica", 10)
        for k, v in cost_breakdown.items():
            ensure_space(1)
            pdf.drawString(x, y, f"{k.title()}: Rs.{v}")
            y -= line_spacing

    # Footer & finalize
    draw_footer(pdf, page_num, width)
    pdf.save()
    buffer.seek(0)
    return buffer
