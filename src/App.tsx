import { TreeView } from "./components/TreeView";
import type { TreeNode } from "./types/tree";

const initialTreeData: TreeNode[] = [
    {
        id: "node-1",
        name: "A",
        isExpanded: true,
        hasLazyChildren: false,
        parentId: null,
        level: 0,
        children: [
            {
                id: "node-2",
                name: "A",
                isExpanded: true,
                hasLazyChildren: false,
                parentId: "node-1",
                level: 1,
                children: [
                    {
                        id: "node-3",
                        name: "A",
                        isExpanded: false,
                        hasLazyChildren: true,
                        parentId: "node-2",
                        level: 2,
                        children: [],
                    },
                    {
                        id: "node-4",
                        name: "A",
                        isExpanded: false,
                        hasLazyChildren: false,
                        parentId: "node-2",
                        level: 2,
                        children: [],
                    },
                    {
                        id: "node-5",
                        name: "A",
                        isExpanded: false,
                        hasLazyChildren: false,
                        parentId: "node-2",
                        level: 2,
                        children: [],
                    },
                ],
            },
            {
                id: "node-6",
                name: "A",
                isExpanded: false,
                hasLazyChildren: false,
                parentId: "node-1",
                level: 1,
                children: [],
            },
        ],
    },
];

function App() {
    return (
        <div className='min-h-screen bg-gray-100 py-8 px-4'>
            <div className='max-w-4xl mx-auto'>
                <div className='mb-6'>
                    <h1 className='text-3xl font-bold text-gray-900 mb-2'>Tree View Component</h1>
                    <p className='text-gray-600'>
                        A fully functional tree view with expand/collapse, add/edit/delete nodes, drag & drop, and lazy loading support.
                    </p>
                </div>

                <div className='bg-white rounded-lg shadow-md p-6'>
                    <TreeView initialData={initialTreeData} />
                </div>
            </div>
        </div>
    );
}

export default App;
