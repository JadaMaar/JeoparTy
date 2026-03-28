import {ChangeDetectorRef, Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {NgForOf} from '@angular/common';
import {FormsModule} from '@angular/forms';
import Database from '@tauri-apps/plugin-sql';
import { saveAs } from 'file-saver';

@Component({
    selector: 'app-home',
    imports: [
        NgForOf,
        FormsModule,
    ],
    templateUrl: './home.html',
    styleUrl: './home.css',
})
export class Home implements OnInit {
    db?: Database;
    boards: any = [];
    showBoardModal = false;
    newBoardName = '';

    openNewBoardModal() {
        this.showBoardModal = true;
        this.newBoardName = ''; // reset
    }

    closeModal() {
        this.showBoardModal = false;
    }

    async createNewBoard() {
        if (this.newBoardName.trim()) {
            // Call your service to create the board with the name
            await this.createBoard(this.newBoardName.trim())
            this.closeModal();
        } else {
            // Optional: show validation message
            alert('Please enter a board name');
        }
    }

    constructor(private router: Router, private cd: ChangeDetectorRef) {}

    async ngOnInit() {
        this.db = await Database.load('sqlite:jeopardy.db');
        await this.loadBoards()
    }

    async loadBoards() {
        this.boards = await (this.db!).select<{ id: string; name: string }[]>(
            'SELECT id, name FROM boards',
        );
    }




    playBoard(board: any) {
        this.router.navigate(['/jeopardy', board.id]);
    }

    editBoard(board: any) {
        this.router.navigate(['/edit', board.id]);
    }

    async createBoard(name: string) {
        const nextId = this.generateId()//Math.max(...this.boards.map((board: any) => board.id)) + 1;
        const newBoard = {
            "id": nextId,
            "name": name,
            "categories": [
                {
                    "name": "Category 1", "questions": [
                        {"value": 100},
                        {"value": 200},
                        {"value": 300},
                        {"value": 400},
                        {"value": 500}
                    ]
                },
                {
                    "name": "Category 2", "questions": [
                        {"value": 100},
                        {"value": 200},
                        {"value": 300},
                        {"value": 400},
                        {"value": 500}
                    ]
                },
                {
                    "name": "Category 3", "questions": [
                        {"value": 100},
                        {"value": 200},
                        {"value": 300},
                        {"value": 400},
                        {"value": 500}
                    ]
                },
                {
                    "name": "Category 4", "questions": [
                        {"value": 100},
                        {"value": 200},
                        {"value": 300},
                        {"value": 400},
                        {"value": 500}
                    ]
                },
                {
                    "name": "Category 5", "questions": [
                        {"value": 100},
                        {"value": 200},
                        {"value": 300},
                        {"value": 400},
                        {"value": 500}
                    ]
                },
            ]
        }
        await this.db?.execute('INSERT INTO boards (id, name, board) VALUES ($1, $2, $3)', [nextId, name, JSON.stringify(newBoard)])
        await this.router.navigate(['/edit', nextId]);
    }

    async deleteBoard(boardToDelete: any) {
        if (!confirm(`Delete "${boardToDelete.name}"?`)) return;

        this.boards = this.boards.filter((b: any) => b !== boardToDelete);
        await this.db?.execute('DELETE FROM boards WHERE id = $1', [boardToDelete.id]);
        await this.loadBoards();
    }

    async exportBoards() {
        const exportBoards = await (this.db!).select<{ id: string; name: string, board: object}[]>(
            'SELECT * FROM boards',
        );

        const blob = new Blob(
            [JSON.stringify(exportBoards, null, 2)],
            { type: 'application/json;charset=utf-8' }
        );

        saveAs(blob, 'jeopardy-boards.json');
    }

    importBoards(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;

        const file = input.files[0];
        const reader = new FileReader();

        reader.onload = () => {
            try {
                const imported = JSON.parse(reader.result as string);
                if (!Array.isArray(imported)) return;

                const newBoards: any[] = [];
                const existingIds = new Set(this.boards.map((b: { id: any; }) => b.id));

                for (const board of imported) {
                    if (!board.id) board.id = this.generateId();
                    while (existingIds.has(board.id)) {
                        board.id = this.generateId();
                    }
                    existingIds.add(board.id);
                    newBoards.push(board);
                }

                this.boards = [...this.boards, ...newBoards];

                localStorage.setItem('boards', JSON.stringify(this.boards));
                this.cd.detectChanges();
                for (var board of newBoards) {
                    this.db?.execute('INSERT INTO boards (id, name, board) VALUES ($1, $2, $3)', [board.id, board.name, board.board])
                }

            } catch (e) {
                console.error('Invalid board file', e);
            }

            // allow re-importing same file later
            input.value = '';
        };

        reader.readAsText(file);
    }

    generateId(): string {
        return crypto.randomUUID();
    }

}
