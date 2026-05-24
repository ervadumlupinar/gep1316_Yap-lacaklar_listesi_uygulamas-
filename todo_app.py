import tkinter as tk
from tkinter import messagebox
from datetime import datetime


class TodoApp:
	def __init__(self, root: tk.Tk) -> None:
		self.root = root
		self.root.title("Yapılacaklar Listesi")
		self.root.geometry("980x700")
		self.root.configure(bg="#EDF5F8")

		self.colors = {
			"bg": "#EDF5F8",
			"card": "#FFFFFF",
			"primary": "#4798B8",
			"secondary": "#3B7C97",
			"text_primary": "#142B33",
			"text_secondary": "#214654",
			"border": "#D7E5EC",
			"muted": "#8BA5B2",
		}

		self.fonts = {
			"title": ("Georgia", 26, "bold"),
			"section": ("Georgia", 14, "bold"),
			"body": ("Segoe UI", 10),
			"body_bold": ("Segoe UI", 10, "bold"),
			"stat": ("Georgia", 16, "bold"),
			"small": ("Segoe UI", 9),
		}

		self.tasks = []
		self.next_id = 1
		self.selected_task_id = None

		self.tag_colors = {
			"Is": "#4798B8",
			"Ev": "#3B7C97",
			"Odev": "#6BA4B8",
			"Kisisel": "#2F6F87",
			"Acil": "#2B5E73",
		}

		self._build_ui()
		self._refresh_task_list()

	def _build_ui(self) -> None:
		header = tk.Frame(self.root, bg=self.colors["bg"])
		header.pack(fill="x", padx=40, pady=(28, 12))

		title = tk.Label(
			header,
			text="Hos geldin, kullanici!",
			font=self.fonts["title"],
			bg=self.colors["bg"],
			fg=self.colors["text_primary"],
		)
		title.pack(anchor="w")

		subtitle = tk.Label(
			header,
			text="Bugun planlarini duzenlemek icin sade ve modern bir alan.",
			font=self.fonts["body"],
			bg=self.colors["bg"],
			fg=self.colors["text_secondary"],
		)
		subtitle.pack(anchor="w", pady=(6, 0))

		stats_frame = tk.Frame(header, bg=self.colors["bg"])
		stats_frame.pack(fill="x", pady=(16, 8))

		self.total_label = self._stat_card(stats_frame, "Toplam", "0")
		self.done_label = self._stat_card(stats_frame, "Tamamlanan", "0")
		self.pending_label = self._stat_card(stats_frame, "Tamamlanmayan", "0")
		self.percent_label = self._stat_card(stats_frame, "% Tamam", "0%")

		content = tk.Frame(self.root, bg=self.colors["bg"])
		content.pack(fill="both", expand=True, padx=40, pady=(8, 28))

		left = tk.Frame(content, bg=self.colors["bg"])
		left.pack(side="left", fill="both", expand=True)

		right = tk.Frame(content, bg=self.colors["bg"])
		right.pack(side="right", fill="y", padx=(24, 0))

		self._build_task_list(left)
		self._build_form(right)

	def _stat_card(self, parent: tk.Frame, label: str, value: str) -> tk.Label:
		card = tk.Frame(
			parent,
			bg=self.colors["card"],
			bd=0,
			highlightthickness=1,
			highlightbackground=self.colors["border"],
		)
		card.pack(side="left", padx=8, ipadx=16, ipady=10)

		tk.Label(
			card,
			text=label,
			bg=self.colors["card"],
			fg=self.colors["text_secondary"],
			font=self.fonts["small"],
		).pack()
		value_label = tk.Label(
			card,
			text=value,
			bg=self.colors["card"],
			fg=self.colors["text_primary"],
			font=self.fonts["stat"],
		)
		value_label.pack()
		return value_label

	def _build_task_list(self, parent: tk.Frame) -> None:
		title = tk.Label(
			parent,
			text="Gorevler",
			bg=self.colors["bg"],
			fg=self.colors["text_primary"],
			font=self.fonts["section"],
		)
		title.pack(anchor="w")

		container = tk.Frame(parent, bg=self.colors["bg"])
		container.pack(fill="both", expand=True, pady=(12, 0))

		self.canvas = tk.Canvas(container, bg=self.colors["bg"], highlightthickness=0)
		scrollbar = tk.Scrollbar(container, orient="vertical", command=self.canvas.yview)
		self.canvas.configure(yscrollcommand=scrollbar.set)

		scrollbar.pack(side="right", fill="y")
		self.canvas.pack(side="left", fill="both", expand=True)

		self.list_frame = tk.Frame(self.canvas, bg=self.colors["bg"])
		self.canvas.create_window((0, 0), window=self.list_frame, anchor="nw")

		self.list_frame.bind(
			"<Configure>",
			lambda event: self.canvas.configure(scrollregion=self.canvas.bbox("all")),
		)

	def _build_form(self, parent: tk.Frame) -> None:
		title = tk.Label(
			parent,
			text="Gorev Ekle / Guncelle",
			bg=self.colors["bg"],
			fg=self.colors["text_primary"],
			font=self.fonts["section"],
		)
		title.pack(anchor="w")

		form = tk.Frame(parent, bg=self.colors["bg"])
		form.pack(fill="y", pady=(12, 0))

		self.title_entry = self._labeled_entry(form, "Baslik")
		self.note_entry = self._labeled_entry(form, "Not / Aciklama")
		self.tag_var = tk.StringVar(value="Is")
		self._labeled_option(form, "Etiket", self.tag_var, list(self.tag_colors.keys()))
		self.date_entry = self._labeled_entry(form, "Son Tarih (YYYY-MM-DD)")

		button_frame = tk.Frame(form, bg=self.colors["bg"])
		button_frame.pack(fill="x", pady=(10, 6))

		self._styled_button(button_frame, "Ekle", self.add_task, primary=True).pack(fill="x", pady=4)
		self._styled_button(button_frame, "Guncelle", self.update_task).pack(fill="x", pady=4)
		self._styled_button(button_frame, "Sil", self.delete_task).pack(fill="x", pady=4)
		self._styled_button(button_frame, "Tamamlandi", self.mark_done).pack(fill="x", pady=4)

	def _labeled_entry(self, parent: tk.Frame, label: str) -> tk.Entry:
		tk.Label(parent, text=label, bg=self.colors["bg"], fg=self.colors["text_secondary"], font=self.fonts["small"]).pack(
			anchor="w",
			pady=(8, 4),
		)
		entry = tk.Entry(parent, font=self.fonts["body"], relief="flat", highlightthickness=1, highlightbackground=self.colors["border"])
		entry.pack(fill="x", ipady=6)
		return entry

	def _labeled_option(self, parent: tk.Frame, label: str, var: tk.StringVar, options: list[str]) -> None:
		tk.Label(parent, text=label, bg=self.colors["bg"], fg=self.colors["text_secondary"], font=self.fonts["small"]).pack(
			anchor="w",
			pady=(8, 4),
		)
		option = tk.OptionMenu(parent, var, *options)
		option.config(
			font=self.fonts["body"],
			bg=self.colors["card"],
			fg=self.colors["text_primary"],
			highlightthickness=1,
			highlightbackground=self.colors["border"],
		)
		option.pack(fill="x", ipady=4)

	def _styled_button(self, parent: tk.Frame, text: str, command, primary: bool = False) -> tk.Button:
		bg = self.colors["primary"] if primary else self.colors["card"]
		fg = "#ffffff" if primary else self.colors["text_primary"]
		active_bg = self.colors["secondary"] if primary else "#E6F0F4"
		button = tk.Button(
			parent,
			text=text,
			command=command,
			bg=bg,
			fg=fg,
			activebackground=active_bg,
			activeforeground=fg,
			relief="flat",
			font=self.fonts["body_bold"],
			cursor="hand2",
		)
		return button

	def _validate_inputs(self) -> bool:
		title = self.title_entry.get().strip()
		if not title:
			messagebox.showwarning("Uyari", "Gorev basligi bos olamaz.")
			return False

		date_text = self.date_entry.get().strip()
		if date_text:
			try:
				datetime.strptime(date_text, "%Y-%m-%d")
			except ValueError:
				messagebox.showwarning(
					"Uyari",
					"Tarih formati gecersiz. Lutfen YYYY-MM-DD formatinda girin. Ornek: 2026-05-24",
				)
				return False

		return True

	def add_task(self) -> None:
		if not self._validate_inputs():
			return

		task = {
			"id": self.next_id,
			"title": self.title_entry.get().strip(),
			"note": self.note_entry.get().strip(),
			"tag": self.tag_var.get(),
			"due": self.date_entry.get().strip(),
			"done": False,
		}
		self.next_id += 1
		self.tasks.append(task)
		self._clear_form()
		self._refresh_task_list()

	def update_task(self) -> None:
		if self.selected_task_id is None:
			messagebox.showwarning("Uyari", "Guncellemek icin bir gorev secin.")
			return
		if not self._validate_inputs():
			return

		task = self._find_task(self.selected_task_id)
		if task is None:
			messagebox.showerror("Hata", "Gorev bulunamadi.")
			return

		task["title"] = self.title_entry.get().strip()
		task["note"] = self.note_entry.get().strip()
		task["tag"] = self.tag_var.get()
		task["due"] = self.date_entry.get().strip()
		self._refresh_task_list()

	def delete_task(self) -> None:
		if self.selected_task_id is None:
			messagebox.showwarning("Uyari", "Silmek icin bir gorev secin.")
			return

		task = self._find_task(self.selected_task_id)
		if task is None:
			messagebox.showerror("Hata", "Gorev bulunamadi.")
			return

		self.tasks = [t for t in self.tasks if t["id"] != self.selected_task_id]
		self.selected_task_id = None
		self._clear_form()
		self._refresh_task_list()

	def mark_done(self) -> None:
		if self.selected_task_id is None:
			messagebox.showwarning("Uyari", "Tamamlamak icin bir gorev secin.")
			return

		task = self._find_task(self.selected_task_id)
		if task is None:
			messagebox.showerror("Hata", "Gorev bulunamadi.")
			return

		task["done"] = True
		self._refresh_task_list()

	def _find_task(self, task_id: int) -> dict | None:
		for task in self.tasks:
			if task["id"] == task_id:
				return task
		return None

	def _clear_form(self) -> None:
		self.title_entry.delete(0, tk.END)
		self.note_entry.delete(0, tk.END)
		self.date_entry.delete(0, tk.END)
		self.tag_var.set("Is")

	def _select_task(self, task_id: int) -> None:
		task = self._find_task(task_id)
		if task is None:
			messagebox.showerror("Hata", "Gorev bulunamadi.")
			return

		self.selected_task_id = task_id
		self.title_entry.delete(0, tk.END)
		self.title_entry.insert(0, task["title"])
		self.note_entry.delete(0, tk.END)
		self.note_entry.insert(0, task["note"])
		self.date_entry.delete(0, tk.END)
		self.date_entry.insert(0, task["due"])
		self.tag_var.set(task["tag"])

	def _refresh_task_list(self) -> None:
		for widget in self.list_frame.winfo_children():
			widget.destroy()

		for task in self.tasks:
			self._create_task_card(self.list_frame, task)

		total = len(self.tasks)
		done = sum(1 for t in self.tasks if t["done"])
		pending = total - done
		percent = f"{int((done / total) * 100) if total else 0}%"

		self.total_label.config(text=str(total))
		self.done_label.config(text=str(done))
		self.pending_label.config(text=str(pending))
		self.percent_label.config(text=percent)

	def _create_task_card(self, parent: tk.Frame, task: dict) -> None:
		card = tk.Frame(
			parent,
			bg=self.colors["card"],
			bd=0,
			highlightthickness=1,
			highlightbackground=self.colors["border"],
		)
		card.pack(fill="x", pady=8)

		top = tk.Frame(card, bg=self.colors["card"])
		top.pack(fill="x", padx=14, pady=(12, 0))

		status = "Tamamlandi" if task["done"] else "Devam ediyor"
		tk.Label(
			top,
			text=task["title"],
			bg=self.colors["card"],
			fg=self.colors["text_primary"],
			font=self.fonts["body_bold"],
		).pack(side="left")

		tk.Label(
			top,
			text=status,
			bg=self.colors["card"],
			fg=self.colors["muted"],
			font=self.fonts["small"],
		).pack(side="right")

		body = tk.Frame(card, bg=self.colors["card"])
		body.pack(fill="x", padx=14, pady=(6, 10))

		tag_color = self.tag_colors.get(task["tag"], "#9ca3af")
		tk.Label(
			body,
			text=task["tag"],
			bg=tag_color,
			fg="#ffffff",
			font=self.fonts["small"],
			padx=10,
			pady=3,
		).pack(side="left")

		due_text = task["due"] if task["due"] else "Tarih yok"
		tk.Label(
			body,
			text=f"Son tarih: {due_text}",
			bg=self.colors["card"],
			fg=self.colors["text_secondary"],
			font=self.fonts["small"],
		).pack(side="left", padx=12)

		if task["note"]:
			tk.Label(
				card,
				text=task["note"],
				bg=self.colors["card"],
				fg=self.colors["text_secondary"],
				font=self.fonts["body"],
				wraplength=460,
				justify="left",
			).pack(fill="x", padx=14, pady=(0, 8))

		actions = tk.Frame(card, bg=self.colors["card"])
		actions.pack(fill="x", padx=14, pady=(0, 12))
		self._styled_button(actions, "Sec", lambda tid=task["id"]: self._select_task(tid)).pack(side="left")
		self._styled_button(actions, "Tamamla", lambda tid=task["id"]: self._mark_done_direct(tid)).pack(
			side="left",
			padx=8,
		)

	def _mark_done_direct(self, task_id: int) -> None:
		task = self._find_task(task_id)
		if task is None:
			messagebox.showerror("Hata", "Gorev bulunamadi.")
			return
		task["done"] = True
		self._refresh_task_list()


if __name__ == "__main__":
	root = tk.Tk()
	app = TodoApp(root)
	root.mainloop()
